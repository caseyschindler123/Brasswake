"""Reproduce the three mono water loops from the approved audition WAVs.

python -I arttools/music/prepare_water.py work/audio-auditions-1226/water
Offsets in the catalog refer to 24 kHz audition frames before downsampling.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import wave

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def render(source, settings):
    with wave.open(io.BytesIO(source), 'rb') as wav:
        if (wav.getframerate(), wav.getsampwidth(), wav.getnchannels()) != (24000, 2, 1):
            raise ValueError('Expected the mono PCM16 audition')
        x = np.frombuffer(wav.readframes(wav.getnframes()), dtype='<i2').astype(float)
    start, frames, overlap = (settings[k] for k in ('start', 'frames', 'overlap'))
    # The approved WAV is itself a loop. The quieter shore wash crosses its end.
    x = np.tile(x, 2)
    y = x[start:start+frames].copy()
    # Blend the tail over the head, then low-pass the circular signal so
    # filtering and decimation introduce no padding at the wrap.
    angle = (1-np.cos(np.arange(overlap)*np.pi/overlap))*np.pi/4
    y[:overlap] = y[:overlap]*np.sin(angle) + x[start+frames:start+frames+overlap]*np.cos(angle)
    f = np.fft.rfftfreq(frames, 1/24000)
    response = .5+.5*np.cos(np.pi*np.clip((f-4900)/1100, 0, 1))
    y = np.fft.irfft(np.fft.rfft(y)*response)[::2] * 10**(settings['gainDB']/20)
    # Put both endpoints near zero even for players that start without a ramp.
    cut = np.argmin(abs(y) + abs(np.roll(y, 1)) + .5*abs(np.roll(y, -1)))
    pcm = np.rint(np.roll(y, -cut)).astype('<i2')
    out = io.BytesIO()
    with wave.open(out,'wb') as wav:
        wav.setparams((1,2,12000,0,'NONE',''))
        wav.writeframes(pcm.tobytes())
    return out.getvalue()


def rebuild(folder):
    catalog = json.loads((HERE/'effects.json').read_text(encoding='utf-8'))['effects']
    outputs = {}
    for kind in ('stream', 'river', 'ocean'):
        key = 's_ambient_' + kind
        entry = catalog[key]
        source = (folder/(kind+'.wav')).read_bytes()
        if hashlib.sha256(source).hexdigest() != entry['origin']['auditionSHA256']:
            raise ValueError('Wrong audition for ' + kind)
        data = render(source, entry['preparation'])
        if hashlib.sha256(data).hexdigest() != entry['sha256']:
            raise ValueError('Water loop mismatch for ' + kind)
        outputs[ROOT/'game/art/fx'/(key+'.wav')] = data
    for target, data in outputs.items():
        target.write_bytes(data)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    rebuild(parser.parse_args().folder)
