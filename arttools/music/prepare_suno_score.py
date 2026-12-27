"""Render the private Suno source MP3s into the game's bounded playback files."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import tempfile

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SPEC = importlib.util.spec_from_file_location('music', HERE/'build_soundtrack.py')
music = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(music)
SR = music.SR
CUES = {'m_death': 9, 'm_victory': 6}
LOOPS = {'m_title', 'm_examiner', 'm_combat'}
CATALOG = HERE/'soundtrack.json'


def prepare(key, origin, sources, ffmpeg, work):
    if not re.fullmatch('m_[a-z_]+', key) or not re.fullmatch('[a-f0-9-]{36}', origin['sourceId']):
        raise ValueError(key)
    path = sources/(origin['sourceId']+'.mp3')
    if hashlib.sha256(path.read_bytes()).hexdigest() != origin['sourceSHA256']:
        raise ValueError('Source hash mismatch ' + key)
    y = music.decode(ffmpeg, path)
    if not np.isfinite(y).all() or len(y) < 10*SR or np.max(abs(y)) < .002:
        raise ValueError('Invalid source ' + key)
    cue = key in CUES
    # Start at the first quiet bow attack. Prefer a lull to cutting a sustained note.
    active = np.flatnonzero(abs(y).max(axis=1) > .006*np.max(abs(y)))
    start = max(0, int(active[0]) - round(.12*SR))
    y = y[start:]
    cap = CUES.get(key, 50 if key in LOOPS else 88 if key.startswith('m_wild_') else 72)
    if len(y) > cap*SR:
        limits = np.arange(round(.82*cap*SR), cap*SR, SR//20)
        width = SR//8
        end = min(limits, key=lambda n: np.mean(y[n-width:n]**2))
        y = y[:end]
    if len(y) < (3 if cue else 24)*SR:
        raise ValueError('Too short ' + key)
    attack = round(SR*(.02 if cue else .5))
    fade = round(SR*(.85 if cue else 3.6))
    y[:attack] *= np.sin(np.linspace(0, np.pi/2, attack))[:, None]**2
    y[-fade:] *= np.cos(np.linspace(0, np.pi/2, fade))[:, None]**2
    y[-round(SR*.07):] = 0
    seconds = round(len(y)/SR, 6)
    if key in LOOPS:
        y = np.concatenate((y, y[:round(1.25*SR)]))
    name = key + ('.wav' if cue else '.mp3')
    out = work/'prepared'/name
    stats = music.encode(ffmpeg, y, out, work, bitrate=96)
    if stats['truePeakDBTP'] >= -1.5 or stats['integratedLUFS'] > -17.2:
        raise ValueError('Unsafe level ' + key)
    return dict(a=0, b=seconds if key in LOOPS else stats['duration'], v=.62, loop=key in LOOPS, path='game/art/mu/'+name,
                origin=origin, startFrame=start, **stats)


def render(sources, ffmpeg, origins, rebuild=True):
    target = ROOT/'game/art/mu'
    if len(origins) != 56 or len({o['sourceId'] for o in origins.values()}) != 56:
        raise ValueError('Expected 56 distinct Suno sources')
    catalog = dict(schemaVersion=3, date='2026-12-22', provider='Suno', retained=[],
                   description='Seasonal wilderness and time-of-day arrivals. Original recordings stay private.',
                   tracks={})
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        def run(key):
            result = prepare(key, origins[key], sources, ffmpeg, work)
            print(key, result['duration'], result['integratedLUFS'], flush=True)
            return result
        with ThreadPoolExecutor(max_workers=3) as pool:
            catalog['tracks'] = dict(zip(origins, pool.map(run, origins)))
        tracks = catalog['tracks']
        if rebuild and json.loads(CATALOG.read_text(encoding='utf-8')) != catalog:
            raise ValueError('Rebuild differs from the approved catalog')
        meta = {key: {field: row[field] for field in ('a', 'b', 'v', 'loop')} for key, row in tracks.items()}
        script = ROOT/'game/src/audio/audio.js'
        text = script.read_text(encoding='utf-8')
        section, = re.findall(r'  const MUSIC = (\{.*?\n  \});', text, flags=re.S)
        packed = ROOT/'arttools/packed_manifest.json'
        manifest = json.loads(packed.read_text(encoding='utf-8'))
        indices = [i for i, row in enumerate(manifest) if row['path'].startswith('art/mu/')]
        if not indices or indices != list(range(indices[0], indices[-1] + 1)):
            raise ValueError('Music inventory must be contiguous')
        entries = []
        for row in tracks.values():
            path = ROOT/row['path']
            path.write_bytes((work/'prepared'/path.name).read_bytes())
            entries.append(dict(path=row['path'][5:], size=row['bytes'], sha256=row['sha256']))
        manifest[indices[0]:indices[-1]+1] = sorted(entries, key=lambda row: row['path'])
        script.write_text(text.replace(section, json.dumps(meta, indent=2).replace('\n','\n  ')),
                          encoding='utf-8', newline='\n')
        for path, data in [(CATALOG, catalog), (packed, manifest)]:
            path.write_text(json.dumps(data, indent=2)+'\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path)
    parser.add_argument('--ffmpeg', default='ffmpeg')
    args = parser.parse_args()
    rows = json.loads(CATALOG.read_text(encoding='utf-8'))['tracks']
    render(args.sources, args.ffmpeg, {k: row['origin'] for k, row in rows.items()})
