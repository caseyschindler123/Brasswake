"""Prepare read-only Stable Audio downloads for the browser; no service requests.

python -I arttools/music/prepare_stable_audio.py --ffmpeg PATH --music-sources DIR --effect-sources DIR
"""
import argparse
import hashlib
import importlib.util
import json
import math
import re
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SR = 44100
FX_SR = 22050
spec = importlib.util.spec_from_file_location('legacy_music_tools', HERE/'build_soundtrack.py')
audio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audio)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def choose_loop_candidate(candidates):
    """Rank only passages that already satisfy both musical join bounds."""
    return max((row for row in candidates if row['phraseSimilarity']>=.80 and row['energyLogMismatch']<=.5),
               key=lambda row:row['score'],default=None)


def select_loop(ffmpeg, path, requested_bpm, beats_per_bar=4):
    """Compare complete 8/16-bar passages on an inferred beat grid.

    Spectral recurrence/energy/onset agreement is a technical heuristic, not
    subjective musical approval. A short blend handles the waveform seam only.
    """
    if beats_per_bar not in (3,4):
        raise ValueError('Supported loop metres are 3/4 and 4/4')
    sr, hop = 11025, 512
    y = audio.decode(ffmpeg, path, sr).mean(axis=1)
    _, times, z = signal.stft(y, fs=sr, nperseg=2048, noverlap=2048-hop)
    mag = np.abs(z)
    freq = np.arange(mag.shape[0])*sr/2048
    flux = np.maximum(np.diff(mag, axis=1, prepend=mag[:, :1]), 0).sum(axis=0)
    flux = np.maximum(flux-np.median(flux), 0)
    ac = signal.correlate(flux, flux, mode='full', method='fft')[len(flux)-1:]
    dt = hop/sr
    beat = 60/requested_bpm
    lags = np.arange(max(2, round(beat*.89/dt)), round(beat*1.11/dt)+1)
    ranked = lags[np.argsort(ac[lags])[-4:]]*dt
    periods = sorted(set([beat, *ranked]))
    chroma = np.zeros((12,len(times)))
    for i, f in enumerate(freq):
        if 70 < f < 2600:
            chroma[round(69+12*np.log2(f/440))%12] += mag[i]
    bands = np.array([mag[(freq>=lo)&(freq<hi)].mean(axis=0) for lo,hi in [(70,250),(250,800),(800,2400),(2400,5000)]])
    features = np.concatenate([chroma/(np.linalg.norm(chroma,axis=0)+1e-9), bands/(np.linalg.norm(bands,axis=0)+1e-9)])
    energy = np.sqrt(np.mean(mag**2,axis=0))
    onset_peaks = signal.find_peaks(flux, distance=max(1,round(beat*.7/dt)))[0]
    starts = [float(times[i]) for i in onset_peaks if 1.2 < times[i] < 20]
    candidates = []
    win = round(1.5/dt)
    for beat_seconds in periods:
        for bars in (8,16):
            period = beat_seconds*beats_per_bar*bars
            if not 24 <= period <= 55:
                continue
            for start in starts:
                end = start+period
                if end+1.5 > len(y)/sr:
                    continue
                ia, ib = round(start/dt), round(end/dt)
                x, q = features[:,ia:ia+win], features[:,ib:ib+win]
                similarity = float(np.sum(x*q)/(np.linalg.norm(x)*np.linalg.norm(q)+1e-9))
                mismatch = abs(math.log((energy[ia:ia+win].mean()+1e-9)/(energy[ib:ib+win].mean()+1e-9)))
                quiet = max(0,.55-energy[ia:ia+win].mean()/(np.median(energy)+1e-9))
                onset_error = abs(flux[ia:ia+win].sum()-flux[ib:ib+win].sum())/(flux[ia:ia+win].sum()+flux[ib:ib+win].sum()+1e-9)
                score = similarity-.15*mismatch-.2*quiet-.04*onset_error+.012*(bars==16)
                candidates.append(dict(startSeconds=start,endSeconds=end,periodBars=bars,meter=f'{beats_per_bar}/4',
                                estimatedBPM=60/beat_seconds,requestedBPM=requested_bpm,
                                phraseSimilarity=similarity,energyLogMismatch=mismatch,score=float(score)))
    best=choose_loop_candidate(candidates)
    if best is None:
        rejected=max(candidates,key=lambda row:row['score'],default=None)
        raise ValueError(f'No sufficiently recurring passage: {path.name}: {rejected}')
    return best


def bake_loop(y, selection):
    a, b = round(selection['startSeconds']*SR), round(selection['endSeconds']*SR)
    # Blend into the material immediately before the opening; the opening
    # downbeat is not duplicated, and the selected whole-bar period is retained.
    n = round(.20*SR)
    z = y[a:b].copy()
    blend = np.linspace(0,1,n,dtype=np.float32)[:,None]
    z[-n:] = z[-n:]*(1-blend)+y[a-n:a]*blend
    return np.concatenate([z,z[:round(audio.TAIL*SR)]]),len(z)/SR


def trim_event(y, sr, ambience=False):
    # Frame RMS rejects isolated codec ticks; include 8 ms of attack pre-roll
    # and 35 ms of trailing room. Never gate the body of an event.
    mono = y.mean(axis=1) if y.ndim==2 else y
    width = max(1,round(.005*sr))
    env = np.sqrt(signal.convolve(mono*mono,np.ones(width)/width,mode='same',method='fft').clip(0))
    active = np.flatnonzero(env > max(float(env.max())*.008,10**(-65/20)))
    if not len(active):
        raise ValueError('Silent source')
    a = max(0,int(active[0])-round(.008*sr))
    b = min(len(y),int(active[-1])+round(.035*sr))
    out = y[a:b].copy()
    fade_in = min(round((.012 if ambience else .002)*sr),len(out)//4)
    fade_out = min(round((.10 if ambience else .025)*sr),len(out)//4)
    shape = (slice(None),None) if out.ndim==2 else slice(None)
    out[:fade_in] *= np.linspace(0,1,fade_in)[shape]
    out[-fade_out:] *= np.linspace(1,0,fade_out)[shape]
    # A short zero tail makes exact natural end and browser completion reliable.
    tail_shape = (round(.025*sr),out.shape[1]) if out.ndim==2 else (round(.025*sr),)
    return np.concatenate([out,np.zeros(tail_shape,dtype=out.dtype)]),dict(trimStartSeconds=a/sr,trimEndSeconds=b/sr,fadeOutSeconds=fade_out/sr)


def effect_level(ident):
    if ident.startswith('s_step_'): return -15
    if ident.startswith('s_ambient_'): return -24
    if ident == 's_click': return -26
    if ident.startswith('s_grade_') or ident in ('s_coins','s_reward'): return -14
    if ident in ('s_door_open','s_door_close'): return -12
    return -8


def prepare(args):
    music_root = Path(args.music_sources)
    music_session = json.loads((music_root/'generation-session.json').read_text())
    work = ROOT/'work/audio'/('stable-preparation-'+music_session.get('date','2026-11-24'))
    work.mkdir(parents=True,exist_ok=True)
    only_track = getattr(args,'only_track',None)
    sources = music_session['tracks']
    if only_track:
        catalog = json.loads((HERE/'soundtrack.json').read_text())
        sources = [source for source in sources if source['id']==only_track]
        if len(sources)!=1 or only_track not in catalog['tracks']:
            raise ValueError('A single-track replacement needs exactly one known music ID')
        old_entry = catalog['tracks'][only_track]
    else:
        if not args.effect_sources:
            raise ValueError('Full preparation requires --effect-sources')
        fx_root = Path(args.effect_sources)
        fx_session = json.loads((fx_root/'sfx-session.json').read_text())
    if not only_track:
        catalog = new_catalog(args,music_session.get('date','2026-11-24'))
    for source in sources:
        ident, loop = source['id'],source['loop']
        path = music_root/source['sourceFiles'][0]
        assert digest(path)==source['sourceSHA256'],ident
        prompt = source.get('submittedPrompt',source['prompt'])
        origin = dict(kind='stable-audio',provider='Stable Audio',model=source['model'],sourceDate=source.get('sourceDate','2026-11-24'),
                      sourceSHA256=digest(path),prompt=prompt,requestedSeconds=source['requestedSeconds'],
                      shape=source['shape'],take=1,subjectiveListening='not performed')
        y = audio.decode(args.ffmpeg,path)
        if loop:
            bpm = float(re.search(r'(\d+) BPM',prompt,re.I)[1])
            selection = select_loop(args.ffmpeg,path,bpm,source.get('beatsPerBar',4))
            y,period = bake_loop(y,selection)
            origin.update(selection=selection,crossfadeSeconds=.2)
        else:
            y,trimming = trim_event(y,SR)
            period = len(y)/SR
            origin['preparation'] = trimming
        out = ROOT/'game/art/mu'/(ident+('.mp3' if loop else '.wav'))
        stats = audio.encode(args.ffmpeg,y,out,work,192)
        entry = dict(a=0,b=round(period,6) if loop else stats['duration'],v=1,loop=loop,
                     path=out.relative_to(ROOT).as_posix(),origin=origin,**stats)
        if loop:
            entry['quality']=audio.seam_stats(audio.decode(args.ffmpeg,out),period)
        if abs(entry['integratedLUFS']+18)>.8 or entry['truePeakDBTP']>=-1.5:
            raise ValueError(f'Music mix outside target: {ident}: {entry}')
        catalog['tracks'][ident]=entry
        print(ident,entry['duration'],entry['integratedLUFS'],entry.get('quality',{}),flush=True)
    if only_track:
        if old_entry['sha256']!=entry['sha256']:
            archive=HERE/'history'/f"{only_track}-{old_entry['origin']['sourceDate']}-{old_entry['sha256'][:8]}.json"
            previous=json.dumps(dict(id=only_track,track=old_entry),indent=2)+'\n'
            if archive.exists() and archive.read_text()!=previous:
                raise ValueError('Refusing to replace an existing historical music entry')
            archive.write_text(previous)
        (HERE/'soundtrack.json').write_text(json.dumps(catalog,indent=2)+'\n')
        script=ROOT/'game/src/audio/audio.js'
        meta={ident:{k:v[k] for k in ('a','b','v','loop')} for ident,v in catalog['tracks'].items()}
        text=re.sub(r'  const MUSIC = \{.*?\n  \};','  const MUSIC = '+json.dumps(meta,indent=2).replace('\n','\n  ')+';',script.read_text(encoding='utf-8'),count=1,flags=re.S)
        script.write_text(text,encoding='utf-8')
        packed=ROOT/'arttools/packed_manifest.json'
        manifest=json.loads(packed.read_text())
        matched=[row for row in manifest if row['path']==entry['path'].removeprefix('game/')]
        if len(matched)!=1: raise ValueError('Expected one existing packed music entry')
        matched[0].update(size=entry['bytes'],sha256=entry['sha256'])
        packed.write_text(json.dumps(manifest,indent=2)+'\n')
        return
    (HERE/'soundtrack.json').write_text(json.dumps(catalog,indent=2)+'\n')

    prepare_effects(args,fx_root,fx_session,catalog,work)


def new_catalog(args,source_date='2026-11-24'):
    catalog = dict(schemaVersion=2,date=source_date,provider='Stable Audio',
                   description='Complete replacement: 26 loops and two musical cues; no historical tracks retained in playback.',
                   retained=[],toolchain=dict(python='3.12',numpy=np.__version__,scipy=__import__('scipy').__version__,
                   ffmpeg=audio.run(args.ffmpeg,'-version').stdout.decode().splitlines()[0],
                   normalization='Constant gain near -18 LUFS; -2.7 dBTP encode ceiling; decoded verification',
                   loopPreparation='8/16-bar recurrence heuristic, 200 ms linear seam blend, 1.25 s copied safety tail',
                   subjectiveListening='Unavailable; technical inspection and browser verification only'),tracks={})
    return catalog


def effect_sources(fx_root,fx_session):
    """Retain the exact source and pack request for each named effect role."""
    sources = []
    for entry in fx_session['effects']:
        kind=entry.get('kind','stable-audio')
        if kind not in ('stable-audio','stable-audio-sampler'):
            raise ValueError('Unknown effect source kind: '+kind)
        origin=dict(kind=kind,model=entry['model'],sourceDate=entry.get('sourceDate',fx_session.get('date','2026-11-24')),
            sourceSHA256=entry['sha256'],prompt=entry['prompt'],requestedSeconds=entry['seconds'],take=1)
        if kind=='stable-audio-sampler':
            if not re.fullmatch(r'[a-f0-9]{64}',entry.get('packArchiveSHA256','')) or not entry.get('packPrompt'):
                raise ValueError('Sampler sources require an archive hash and the exact pack prompt')
            if type(entry.get('pad')) is not int or not 1<=entry['pad']<=8:
                raise ValueError('Sampler sources require a pad number from 1 to 8')
            origin.update(packArchiveSHA256=entry['packArchiveSHA256'],packPrompt=entry['packPrompt'],pad=entry['pad'])
        sources.append((entry['id'],fx_root/entry['file'],entry['hook'],origin))
    for pack in fx_session.get('packs',[]):
        material = pack['id'].removeprefix('footsteps_')
        for i, relative in enumerate(pack['files'],1):
            path=fx_root/relative
            sources.append((f's_step_{material}_{i}',path,'step:'+material,dict(kind='stable-audio-sampler',
                sourceSHA256=digest(path),packArchiveSHA256=pack['archiveSHA256'],variation=i,
                promptRetention='Exact pack prompt not retained; isolated fantasy-game footfall on '+material)))
    ids=[row[0] for row in sources]
    if len(ids)!=len(set(ids)):
        raise ValueError('Effect source roles must be unique')
    return sources


def prepare_effects(args,fx_root,fx_session,catalog,work):
    effects = dict(schemaVersion=1,date=fx_session.get('date','2026-11-24'),provider='Stable Audio',sampleRate=FX_SR,channels=1,
                   description='64 prepared mono PCM16 effects, short onset/tail fades and per-role peak/energy bounds.',
                   subjectiveListening='Unavailable; technical inspection and browser verification only',effects={})
    sources=effect_sources(fx_root,fx_session)
    for ident,path,hook,origin in sources:
        assert digest(path)==origin['sourceSHA256'],ident
        y = audio.decode(args.ffmpeg,path,FX_SR).mean(axis=1)
        y,trimming = trim_event(y,FX_SR,ident.startswith('s_ambient_'))
        peak,rms = float(np.max(np.abs(y))),float(np.sqrt(np.mean(y*y)))
        target = effect_level(ident)
        # Peak limits preserve transient contrast. The RMS ceiling prevents a
        # dense one-second export from overpowering a brief attack transient.
        gain = min(10**(target/20)/peak,10**((target-7)/20)/rms)
        y *= gain
        out = ROOT/'game/art/fx'/(ident+'.wav')
        out.parent.mkdir(parents=True,exist_ok=True)
        wavfile.write(out,FX_SR,np.round(np.clip(y,-.99,.99)*32767).astype(np.int16))
        decoded=audio.decode(args.ffmpeg,out,FX_SR)
        effects['effects'][ident]=dict(path=out.relative_to(ROOT).as_posix(),hook=hook,origin=origin,
            preparation={**trimming,'gainDB':20*math.log10(gain),'peakCeilingDBFS':target},
            sampleRate=FX_SR,channels=1,duration=round(len(y)/FX_SR,6),bytes=out.stat().st_size,sha256=digest(out),
            samplePeakDBFS=round(20*math.log10(float(np.max(np.abs(decoded)))),3),
            rmsDBFS=round(20*math.log10(float(np.sqrt(np.mean(decoded*decoded)))),3))
        print(ident,len(y)/FX_SR,effects['effects'][ident]['samplePeakDBFS'],flush=True)
    assert len(catalog['tracks'])==28 and len(effects['effects'])==64
    (HERE/'effects.json').write_text(json.dumps(effects,indent=2)+'\n')
    # Only explicit audio regions are synchronized; art coordinates are untouched.
    script = ROOT/'game/src/audio/audio.js'
    text = script.read_text(encoding='utf-8')
    meta = {ident:{k:v[k] for k in ('a','b','v','loop')} for ident,v in catalog['tracks'].items()}
    text = re.sub(r'  const MUSIC = \{.*?\n  \};', '  const MUSIC = '+json.dumps(meta,indent=2).replace('\n','\n  ')+';',text,count=1,flags=re.S)
    sample_meta = {ident:entry['duration'] for ident,entry in effects['effects'].items()}
    text = re.sub(r'  const SAMPLES = \{.*?\};', '  const SAMPLES = '+json.dumps(sample_meta,indent=2).replace('\n','\n  ')+';',text,count=1,flags=re.S)
    script.write_text(text,encoding='utf-8')
    packed = ROOT/'arttools/packed_manifest.json'
    manifest = json.loads(packed.read_text())
    manifest = [x for x in manifest if not x['path'].startswith(('art/mu/','art/fx/'))]
    for path in sorted([*(ROOT/'game/art/mu').glob('*'),*(ROOT/'game/art/fx').glob('*')]):
        if path.is_file():
            manifest.append(dict(path='art/'+path.relative_to(ROOT/'game/art').as_posix(),size=path.stat().st_size,sha256=digest(path)))
    packed.write_text(json.dumps(sorted(manifest,key=lambda x:x['path']),indent=2)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ffmpeg',required=True)
    parser.add_argument('--music-sources',required=True)
    parser.add_argument('--effect-sources')
    parser.add_argument('--only-track',help='Replace one existing music entry; preserve every other asset')
    prepare(parser.parse_args())
