"""Bounded soundtrack regressions; --ffmpeg also checks every actual audio.

  python -I arttools/music/test_soundtrack.py
  python -I arttools/music/test_soundtrack.py --ffmpeg /path/to/ffmpeg.exe

The latter decodes files afresh and measures EBU loudness/true peaks. It does
not trust the catalog's stored measurements as a substitute for verification.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np

HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('soundtrack',HERE/'build_soundtrack.py')
music=importlib.util.module_from_spec(spec); spec.loader.exec_module(music)
FFMPEG=None
prep_spec=importlib.util.spec_from_file_location('stable_preparation',HERE/'prepare_stable_audio.py')
preparation=importlib.util.module_from_spec(prep_spec); prep_spec.loader.exec_module(preparation)


class SamplerSourceTests(unittest.TestCase):
    def source(self):
        return dict(id='s_door_open',file='pack02/raw/CONTENT_05.mp3',hook='door:open',
                    kind='stable-audio-sampler',model='Stable Audio 3',sha256='a'*64,
                    prompt='Solo wooden door opening, short hinge creak and latch release',seconds=2,
                    packArchiveSHA256='b'*64,packPrompt='Isolated foley for a fantasy role-playing video game',pad=5)

    def test_named_sampler_roles_preserve_exact_source_and_pack_provenance(self):
        source=self.source()
        rows=preparation.effect_sources(Path('sources'),dict(date='2026-11-25',effects=[source],packs=[]))
        self.assertEqual(len(rows),1)
        ident,path,hook,origin=rows[0]
        self.assertEqual((ident,path,hook),('s_door_open',Path('sources/pack02/raw/CONTENT_05.mp3'),'door:open'))
        self.assertEqual(origin['prompt'],source['prompt'])
        self.assertEqual(origin['packPrompt'],source['packPrompt'])
        self.assertEqual(origin['packArchiveSHA256'],source['packArchiveSHA256'])
        self.assertEqual(origin['sourceSHA256'],source['sha256'])
        self.assertEqual((origin['pad'],origin['sourceDate']),(5,'2026-11-25'))
        self.assertEqual(origin['kind'],'stable-audio-sampler')

    def test_incomplete_sampler_provenance_is_rejected(self):
        for key,value in [('packArchiveSHA256',''),('packPrompt',''),('pad',0),('pad',9),('pad',1.5)]:
            with self.subTest(field=key,value=value):
                source={**self.source(),key:value}
                with self.assertRaisesRegex(ValueError,'Sampler sources require'):
                    preparation.effect_sources(Path('sources'),dict(effects=[source]))

    def test_duplicate_effect_roles_are_rejected(self):
        source=self.source()
        with self.assertRaisesRegex(ValueError,'roles must be unique'):
            preparation.effect_sources(Path('sources'),dict(effects=[source,source]))


class CompositionTests(unittest.TestCase):
    def test_invalid_top_score_cannot_hide_a_qualifying_phrase(self):
        # Slagdeep's first source has a valid phrase whose blended ranking is
        # slightly below an interval that fails the unchanged recurrence bound.
        invalid=dict(phraseSimilarity=.7914687149617096,energyLogMismatch=.18433082002951867,score=.7697703242301941)
        valid=dict(phraseSimilarity=.8304840616742543,energyLogMismatch=.3889861254686435,score=.7619056)
        self.assertIs(preparation.choose_loop_candidate([invalid,valid]),valid)
        self.assertIs(preparation.choose_loop_candidate([valid,invalid]),valid)

    def test_loop_candidate_ranking_never_waives_either_join_bound(self):
        candidates=[dict(phraseSimilarity=.799,energyLogMismatch=.1,score=.99),
                    dict(phraseSimilarity=.99,energyLogMismatch=.501,score=.99)]
        self.assertIsNone(preparation.choose_loop_candidate(candidates))

    def test_triple_metre_loop_preserves_complete_sixteen_bar_phrases(self):
        sr=11025
        t=np.arange(sr*60,dtype=np.float64)/sr
        beat=t*76/60
        notes=np.array([0,4,7,2,5,9,4,7,11,0,5,9,2,7,11,0])
        frequency=220*2**(notes[(beat//3).astype(int)%16]/12)
        tone=(np.sin(np.cumsum(2*np.pi*frequency/sr))*(.3+.7*np.exp(-5*(beat%1)))).astype(np.float32)
        with patch.object(preparation.audio,'decode',return_value=np.column_stack([tone,tone])):
            result=preparation.select_loop(None,Path('triple-metre-fixture.wav'),76,3)
        self.assertEqual(result['meter'],'3/4')
        self.assertEqual(result['periodBars'],16)
        self.assertAlmostEqual((result['endSeconds']-result['startSeconds'])*result['estimatedBPM']/60,48)
        self.assertGreaterEqual(result['phraseSimilarity'],.80)

    def test_legacy_builder_cannot_overwrite_the_replacement_catalog(self):
        with self.assertRaisesRegex(ValueError,'Historical renderer cannot overwrite'):
            music.build(None)

    def test_written_phrases_have_complete_bars_and_distinct_scores(self):
        signatures=set()
        for score in music.SCORES:
            for phrase in [score['A'],score['B']]:
                self.assertEqual(len(phrase),4)
                for bar in phrase: self.assertEqual(sum(d for _,d in bar),score['meter'])
            self.assertNotEqual(score['A'],score['B'])
            notes,beats,_=music.compose(score)
            seconds=beats*60/score['bpm']
            self.assertGreaterEqual(seconds,35)
            self.assertLessEqual(seconds,75)
            signatures.add(repr((score['tonic'],score['mode'],score['A'],score['B'])))
            self.assertGreaterEqual(len(set(n[4] for n in notes)),4)
        self.assertEqual(len(signatures),15)

    def test_standard_midi_is_reproducible_and_round_trips_notes(self):
        score=music.SCORES[0]; notes,beats,_=music.compose(score)
        work=music.ROOT/'work'/'soundtrack-tests'
        work.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory(dir=work) as folder:
            a=Path(folder)/'a.mid'; b=Path(folder)/'b.mid'
            for path in [a,b]: music.write_midi(path,notes,score['bpm'],beats,score['title'])
            self.assertEqual(a.read_bytes(),b.read_bytes())
            self.assertEqual(a.read_bytes()[:4],b'MThd')
            decoded,bpm,length=music.read_midi(a)
            self.assertEqual(len(decoded),len(notes))
            self.assertEqual(length,beats)
            self.assertAlmostEqual(bpm,score['bpm'],places=4)
            self.assertEqual(sorted(n[2] for n in decoded),sorted(n[2] for n in notes))

    def test_releases_and_reflections_wrap_instead_of_being_cut(self):
        # A harp note begins shortly before the seam. Its ringing release must
        # continue at time zero and match the explicit post-loop safety tail.
        notes=[(3.75,.15,69,90,'harp',-.3)]
        rendered,period=music.render(notes,60,4,True,sr=8000)
        n=round(period*8000)
        self.assertGreater(float(np.max(np.abs(rendered[:800]))),.001)
        np.testing.assert_array_equal(rendered[n:],rendered[:len(rendered)-n])
        # At 8 kHz an ordinary 440 Hz sample step can exceed .025. Compare
        # the seam to the same ringing note's neighboring natural derivatives.
        seam=float(np.max(np.abs(rendered[n-1]-rendered[0])))
        neighbors=np.concatenate([rendered[:80],rendered[n-80:n]])
        self.assertLessEqual(seam,float(np.max(np.abs(np.diff(neighbors,axis=0))))+.0001)
        self.assertTrue(np.isfinite(rendered).all())
        self.assertLess(float(np.max(np.abs(rendered))),1)
        np.testing.assert_array_equal(rendered,music.render(notes,60,4,True,sr=8000)[0])

    def test_all_instruments_are_finite_and_release_to_silence(self):
        for name in music.INSTRUMENTS:
            y=music.voice(60,.3,name,90,sr=8000)
            self.assertTrue(np.isfinite(y).all(),name)
            self.assertLess(np.max(np.abs(y)),1,name)
            self.assertLess(np.max(np.abs(y[-8:])),.002,name)


class AssetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog=json.loads((HERE/'soundtrack.json').read_text(encoding='utf-8'))
        cls.prior=json.loads((HERE/'history/soundtrack-before-seasonal-2026-12-22.json').read_text(encoding='utf-8'))

    def test_complete_inventory_provenance_and_hashes(self):
        tracks=self.catalog['tracks']
        self.assertEqual(len(tracks),56)
        self.assertEqual(len({e['origin']['sourceId'] for e in tracks.values()}),56)
        self.assertEqual(len({e['origin']['sourceSHA256'] for e in tracks.values()}),56)
        self.assertEqual(len({e['sha256'] for e in tracks.values()}),56)
        self.assertLess(sum(e['bytes'] for e in tracks.values()),64*1024*1024)
        self.assertEqual({(music.ROOT/e['path']).name for e in tracks.values()}, {p.name for p in (music.ROOT/'game/art/mu').iterdir() if p.is_file()})
        self.assertEqual(self.catalog['retained'],[])
        for ident,entry in tracks.items():
            cue=ident in ('m_victory','m_death')
            path=music.ROOT/entry['path']
            self.assertEqual(path.name,ident+('.wav' if cue else '.mp3'))
            self.assertEqual(entry['sha256'],hashlib.sha256(path.read_bytes()).hexdigest())
            self.assertEqual(path.stat().st_size,entry['bytes'])
            self.assertEqual(entry['v'],.62)
            self.assertEqual(entry['a'],0)
            self.assertEqual(entry['sampleRate'],44100)
            self.assertEqual(entry['channels'],2)
            self.assertEqual(entry['loop'],ident in ('m_title','m_combat','m_examiner'))
            if entry['loop']:
                self.assertGreaterEqual(entry['duration']-entry['b'],1)
            else:
                self.assertEqual(entry['b'],entry['duration'])
            if cue:
                sr,pcm=music.wavfile.read(path)
                self.assertEqual(sr,music.SR)
                self.assertEqual(pcm.dtype,np.dtype('int16'))
                self.assertEqual(pcm.shape[1],2)
                self.assertLessEqual(abs(len(pcm)/sr-entry['duration']),1/sr)
                self.assertGreater(entry['duration'],3)
                self.assertLess(entry['duration'],16)
            else:
                self.assertGreaterEqual(entry['b'],24)
                self.assertLessEqual(entry['b'],88)
            origin=entry['origin']
            self.assertEqual(origin['kind'],'suno')
            self.assertTrue(origin['instrumental'])
            self.assertTrue(origin['model'] and origin['prompt'] and origin['title'])
            self.assertRegex(origin['sourceSHA256'],r'^[a-f0-9]{64}$')

    def test_historical_inventory(self):
        tracks=self.prior['tracks']
        self.assertEqual(len(tracks),28)
        for ident,entry in tracks.items():
            origin=entry['origin']
            self.assertEqual(len(origin['sourceSHA256']),64)
            self.assertIn(origin['kind'],('stable-audio','user-supplied-suno'))
            if origin['kind']=='stable-audio':
                self.assertEqual(origin['model'],'Stable Audio 3 (UI default)')
                self.assertRegex(origin['prompt'],r'video game|fantasy role-playing game')
                self.assertEqual(origin['take'],1)
                self.assertEqual(origin['requestedSeconds'],60 if entry['loop'] else 6 if ident=='m_victory' else 9)
            if entry['loop']:
                selection=origin['selection']
                if 'periodBars' in selection:
                    self.assertIn(selection['periodBars'],(8,16))
                    self.assertAlmostEqual(entry['b'],selection['endSeconds']-selection['startSeconds'],places=4)
                    self.assertLessEqual(abs(selection['estimatedBPM']/selection['requestedBPM']-1),.13)
                else:
                    self.assertEqual(origin['kind'],'user-supplied-suno')
                    self.assertAlmostEqual(entry['b'],selection['b']-selection['a'],places=4)
                self.assertGreaterEqual(selection['phraseSimilarity'],.80)
                self.assertLessEqual(selection['energyLogMismatch'],.5)
        self.assertEqual(len({e['origin']['sourceSHA256'] for e in tracks.values()}),28)
        # Historical scores remain editable and auditable without supplying the
        # replacement game's soundtrack or overwriting the new catalog.
        history=json.loads((HERE/'history/soundtrack-2026-11-22.json').read_text())
        old_midis=[e for e in history['tracks'].values() if 'midi' in e]
        self.assertEqual(len(old_midis),17)
        for entry in old_midis:
            self.assertEqual(hashlib.sha256((music.ROOT/entry['midi']).read_bytes()).hexdigest(),entry['origin']['midiSHA256'])

    def test_loop_metadata_preserves_complete_phrases_in_the_requested_metre(self):
        for ident,entry in self.prior['tracks'].items():
            if not entry['loop']: continue
            with self.subTest(track=ident):
                selection=entry['origin']['selection']
                # The original eight Suno loops predate requested-metre
                # metadata; their precise bytes/selection are checked below.
                if 'periodBars' not in selection: continue
                self.assertIn(selection['meter'],('3/4','4/4'))
                beats_per_bar=int(selection['meter'].split('/')[0])
                expected=selection['periodBars']*beats_per_bar*60/selection['estimatedBPM']
                self.assertAlmostEqual(entry['b'],expected,places=4)

    def test_original_suno_roles_and_other_music_are_preserved(self):
        baseline=json.loads((HERE/'history/soundtrack-before-suno-2026-11-26.json').read_text())
        history=json.loads((HERE/'history/soundtrack-2026-11-22.json').read_text())
        expected={'m_tallyport','m_brackwater','m_haverly','m_four_fords','m_cinderwick',
                  'm_kell','m_highwatch','m_aldermoot','m_bilge','m_sunken_sluice','m_combat'}
        tracks=self.prior['tracks']
        self.assertEqual({key for key,e in tracks.items() if e['origin']['kind']=='user-supplied-suno'},expected)
        for ident,entry in tracks.items():
            with self.subTest(track=ident):
                if ident not in expected:
                    self.assertEqual(entry,baseline['tracks'][ident])
                elif ident in history['tracks']:
                    self.assertEqual(entry,history['tracks'][ident])
                else:
                    origin=entry['origin']
                    self.assertEqual(origin['sourceCommit'],'ec29131')
                    self.assertEqual(origin['sourcePath'],f'game/art/mu/{ident}.mp3')
                    selection=origin['selection']
                    self.assertGreaterEqual(selection['startSeconds'],origin['formerLoop']['a'])
                    self.assertLessEqual(selection['endSeconds'],origin['formerLoop']['b'])
                    self.assertNotEqual(entry['sha256'],baseline['tracks'][ident]['sha256'])

    def test_actual_audio_levels_lengths_and_loop_tails(self):
        if not FFMPEG: self.skipTest('Pass --ffmpeg for actual audio decode and level checks')
        for ident,entry in self.catalog['tracks'].items():
            with self.subTest(track=ident):
                path=music.ROOT/entry['path']
                y=music.decode(FFMPEG,path)
                self.assertTrue(np.isfinite(y).all())
                self.assertAlmostEqual(len(y)/music.SR,entry['duration'],places=5)
                stats=music.loudness(FFMPEG,path)
                self.assertLess(abs(float(stats['input_i'])+18),.8)
                self.assertLess(float(stats['input_tp']),-1.5)
                self.assertLess(np.max(np.abs(y)),10**(-1.5/20))
                if entry['loop']:
                    q=music.seam_stats(y,entry['b'])
                    self.assertGreaterEqual(q['tailSeconds'],1)
                    self.assertLess(q['wrapTailRMSDifference'],.006)
                    self.assertLess(q['seamJump'],max(.02,q['localDerivativeP999']*3))
                else:
                    self.assertLess(np.max(np.abs(y[-1000:])),.002)


class EffectAssetTests(unittest.TestCase):
    def test_source_wav_budget(self):
        spec=importlib.util.spec_from_file_location('effects',HERE/'prepare_elevenlabs.py')
        effects=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(effects)
        limit=10*1024**2
        effects.check_effect_size(limit-1)
        for size in (limit,limit+1):
            with self.assertRaisesRegex(ValueError, 'under 10 MiB'):
                effects.check_effect_size(size)

    def test_complete_effect_inventory_and_actual_pcm(self):
        catalog=json.loads((HERE/'effects.json').read_text())
        effects=catalog['effects']
        water={'s_ambient_stream':3.5, 's_ambient_river':3.75, 's_ambient_ocean':8.5}
        banks={k for k,e in effects.items() if e['origin']['kind']=='recorded-mix'}
        self.assertEqual(len(banks),37)
        self.assertEqual(len(effects)-len(banks),297)
        self.assertEqual(banks,{k for k in effects if k.startswith('s_mix_')})
        mix_keys=set()
        self.assertEqual({k for k,e in effects.items() if e['origin']['kind']=='field-recording'},set(water))
        self.assertEqual(len({effects[k]['origin']['auditionSHA256'] for k in water}),3)
        self.assertLessEqual(sum(effects[k]['bytes'] for k in water),380000)
        self.assertEqual({(music.ROOT/e['path']).name for e in effects.values()}, {p.name for p in (music.ROOT/'game/art/fx').iterdir() if p.is_file()})
        self.assertEqual(len({e['sha256'] for e in effects.values()}),297+len(banks))
        foley={key for key in effects if key.startswith(('s_door_', 's_hoof_'))}
        self.assertEqual(len(foley),14)
        generated=[layer for key,entry in effects.items() if key not in foley and key not in water and key not in banks for layer in entry['origin']['layers']]
        # The existing three-contact stack is cut from the single and large stack masters.
        self.assertEqual(len(generated),284)
        stack=effects['s_chip_few']['origin']['layers']
        single,large=(effects[k]['origin']['layers'][0] for k in ('s_chip_one','s_chip_stack'))
        self.assertEqual([part['offset'] for part in stack],[0,840,1700])
        for field in ('sourceSHA256','generationId'):
            self.assertEqual([part[field] for part in stack],[single[field],large[field],single[field]])
        originals=[layer for k,entry in effects.items() if entry['origin']['kind']=='elevenlabs-sfx' and k!='s_chip_few'
                   for layer in entry['origin']['layers']]
        self.assertEqual(len(originals),281)
        self.assertEqual(len({layer['sourceSHA256'] for layer in originals}),281)
        self.assertEqual(len({layer['generationId'] for layer in originals}),281)
        recorded=[layer for key in foley for layer in effects[key]['origin']['layers']]
        self.assertEqual(len(recorded),15)
        self.assertEqual(len({(part['sourceSHA256'],part['start'],part['end']) for part in recorded}),15)
        self.assertEqual(len({part['sourceSHA256'] for part in recorded}),3)
        self.assertEqual(catalog['foley']['license'],'CC0-1.0')
        for ident,entry in effects.items():
            with self.subTest(effect=ident):
                path=music.ROOT/entry['path']
                self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),entry['sha256'])
                self.assertEqual(path.stat().st_size,entry['bytes'])
                sr,pcm=music.wavfile.read(path)
                extra=ident.startswith(('s_call_', 's_wound_', 's_fall_', 's_far_', 's_hoof_'))
                self.assertEqual(sr,12000 if ident in water or ident=='s_ambient_market' else 16000 if extra else 22050)
                self.assertEqual(entry['sampleRate'],sr)
                if ident.startswith('s_hoof_'):
                    self.assertLess(entry['duration'],.18)
                    self.assertLessEqual(entry['preparation']['peakCeilingDBFS'],-18)
                if ident.startswith('s_far_'):
                    self.assertLessEqual(entry['preparation']['peakCeilingDBFS'],-22)
                self.assertEqual(pcm.ndim,1)
                self.assertEqual(pcm.dtype,np.dtype('int16'))
                self.assertLess(abs(len(pcm)/sr-entry['duration']),1/sr)
                self.assertGreater(entry['duration'],.03)
                if ident in water:
                    self.assertEqual(entry['duration'],water[ident])
                elif ident=='s_ambient_market':
                    self.assertEqual(entry['duration'],10)
                    self.assertEqual(entry['preparation']['crossfadeSamples'],sr//2)
                else:
                    self.assertLess(entry['duration'],4.1)
                y=pcm.astype(np.float64)/32768
                peak=float(np.max(np.abs(y)))
                self.assertGreater(peak,.001)
                self.assertLess(peak,10**((entry['preparation']['peakCeilingDBFS']+.02)/20))
                self.assertLess(float(np.sqrt(np.mean(y*y))),10**((entry['preparation']['peakCeilingDBFS']-6.9)/20))
                if ident in water:
                    origin=entry['origin']
                    self.assertEqual(origin['license'],'https://creativecommons.org/publicdomain/zero/1.0/')
                    self.assertIn('/people/'+origin['author']+'/',origin['source'])
                    self.assertRegex(origin['auditionSHA256'],r'^[0-9a-f]{64}$')
                    self.assertLess(abs(y[0]-y[-1]),.004)
                    self.assertLess(abs(y[0]-y[-1]),np.median(np.abs(np.diff(y))))
                    for edge in (y[:sr//20],y[-sr//20:]):
                        self.assertGreater(np.sqrt(np.mean(edge**2)),.003)
                    continue
                if ident=='s_ambient_market':
                    self.assertLess(abs(y[0]-y[-1]),.004)
                    for edge in (y[:sr//20],y[-sr//20:]):
                        self.assertGreater(np.sqrt(np.mean(edge**2)),.001)
                else:
                    self.assertLess(np.max(np.abs(y[-round(.02*sr):])),.0001)
                origin=entry['origin']
                if ident in banks:
                    end=0
                    for key,clip in origin['clips'].items():
                        self.assertNotIn(key,mix_keys)
                        mix_keys.add(key)
                        start=clip['start']
                        self.assertGreaterEqual(start,end)
                        self.assertFalse(np.any(pcm[end:start]))
                        end=start+clip['frames']
                        self.assertLess(end,len(pcm))
                        samples=np.abs(y[start:end])
                        self.assertGreater(np.max(samples),.003)
                        self.assertLess(np.max(samples),.98)
                        frames=np.flatnonzero(samples>np.max(samples)*.02)
                        self.assertLess(frames[0]/sr,.6 if key.endswith(':cast') else .06)
                        sources=[catalog['mixSources'][s] for s in clip['sources']]
                        self.assertTrue(any(s.get('license')=='CC0 1.0' for s in sources))
                        self.assertTrue(any('generated' in s.get('type','') for s in sources))
                        for s in sources:
                            self.assertRegex(s['sha256'],r'^[0-9a-f]{64}$')
                    self.assertFalse(np.any(pcm[end:]))
                    continue
                activity=np.flatnonzero(np.abs(y)>peak*.01)
                self.assertLess(activity[0]/sr,.15 if ident.startswith('s_ambient_') else .06)
                if ident in foley:
                    self.assertEqual(origin['kind'],'cc0-foley')
                    collection='riding' if ident.startswith('s_hoof_') else 'doors'
                    self.assertEqual(origin['collection'],collection)
                    recordings=catalog['foley'][collection]['recordings']
                    self.assertEqual(len(recordings),2 if collection=='riding' else 1)
                    for source in recordings:
                        self.assertTrue(source['author'])
                        self.assertTrue(source['url'].startswith('https://freesound.org/people/'+source['author']+'/sounds/'))
                    parts=origin['layers']
                    self.assertEqual(len(parts),2 if ident=='s_door_open' else 1)
                    for part in parts:
                        self.assertEqual(part['file'],'gallop.wav' if collection=='riding' else ident[2:].replace('_','-')+'.wav')
                        self.assertRegex(part['sourceSHA256'],r'^[0-9a-f]{64}$')
                        self.assertLess(part['start'],part['end'])
                        self.assertLessEqual(part['offset']+part['end']-part['start'],len(pcm))
                    continue
                self.assertEqual(origin['kind'],'elevenlabs-sfx')
                self.assertEqual(origin['model'],'eleven_text_to_sound_v3')
                if ident in {'s_chip_one','s_chip_few','s_chip_stack'}:
                    self.assertEqual(origin['settings'],'Flow defaults')
                    self.assertEqual(entry['hook'],'pokerChips')
                    self.assertLess(entry['duration'],.8)
                else:
                    self.assertEqual(origin['promptInfluence'],.55)
                parts=origin['layers']
                self.assertEqual(len(parts),3 if ident in ('s_fish_cast','s_chip_few') else 1)
                if ident=='s_fish_cast':
                    self.assertEqual([part['file'].split('-')[0] for part in parts],['rod','line','lure'])
                    self.assertEqual([part['offset'] for part in parts],[0,round(.115*sr),round(.60*sr)])
                    self.assertLess(parts[1]['level'],parts[2]['level'])
                for layer in parts:
                    self.assertRegex(layer['sourceSHA256'],r'^[0-9a-f]{64}$')
                    self.assertTrue(layer['generationId'])
                    self.assertTrue(layer['prompt'])
                    self.assertLess(layer['start'],layer['end'])
                    self.assertIn(layer['take'],range(1,5))
                if ident.startswith('s_step_'):
                    sand=ident.startswith('s_step_sand_')
                    self.assertLess(entry['duration'],60/180 if sand else .24)
                    self.assertLess(peak,10**(-17.9/20))
                    # A footfall must finish before the next running contact;
                    # room noise or a second step cannot stretch the event.
                    frame=round((.24 if sand else .18 if ident.startswith('s_step_snow_') else .12)*sr)
                    self.assertGreater(np.sum(y[:frame]**2)/np.sum(y*y),.85)
        for surface in ('stone','soil','wood','sand','snow'):
            contacts=[effects[f's_step_{surface}_{n}']['origin']['layers'][0] for n in range(1,5)]
            self.assertEqual(len({part['file'] for part in contacts}),4)
            self.assertTrue(all(part['file'].removeprefix('alt_').startswith(f'step_{surface}-')
                                for part in contacts))
        self.assertEqual(len(mix_keys),142)
        self.assertLess(sum(e['bytes'] for e in effects.values()),10*1024**2)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ffmpeg')
    args,rest=parser.parse_known_args()
    FFMPEG=args.ffmpeg
    unittest.main(argv=[__file__,*rest])
