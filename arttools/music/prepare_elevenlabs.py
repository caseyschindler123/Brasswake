"""Rebuild effects from private originals, approved local WAVs and effects.json."""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SR = 22050


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def decode(path, ffmpeg, rate=SR):
    data = subprocess.check_output([ffmpeg, '-v', 'error', '-i', str(path),
                                    '-ar', str(rate), '-ac', '1', '-f', 'f32le', '-'])
    y = np.frombuffer(data, dtype='<f4').astype(float)
    return signal.sosfilt(signal.butter(2, 58, btype='highpass', fs=rate, output='sos'), y)


def mix(parts, ceiling, rate=SR, crossfade=0):
    # Normalize layers separately so that the line stays behind the rod and lure.
    y = np.zeros(max(layer['offset'] + layer['end'] - layer['start'] for layer, _ in parts))
    for layer, source in parts:
        x = source[layer['start']:layer['end']].copy()
        if not len(x) or not np.isfinite(x).all() or max(abs(x)) < 1e-5:
            raise ValueError('Invalid source for ' + layer['file'])
        for samples, edge in [(layer['attack'], x), (layer['release'], x[::-1])]:
            edge[:samples] *= np.sin(np.linspace(0, np.pi / 2, samples)) ** 2
        offset = layer['offset']
        y[offset:offset+len(x)] += x * layer['level'] / np.max(np.abs(x))
    if crossfade:
        # Overlap the final half second with the opening. Preserve continuous
        # samples on either side of the wrap instead of padding with silence.
        phase = np.linspace(0, np.pi / 2, crossfade)
        y[:crossfade] = y[:crossfade] * np.sin(phase) + y[-crossfade:] * np.cos(phase)
        y = y[:-crossfade]
    gain = min(10**(ceiling/20)/np.max(np.abs(y)),
               10**((ceiling-8)/20)/np.sqrt(np.mean(y*y)))
    return np.round(np.pad(y * gain, (0, 0 if crossfade else round(rate*.026))) * 32767).astype('<i2')


def check_effect_size(total_bytes):
    if total_bytes >= 10*1024**2:
        raise ValueError(f'Effects must be under 10 MiB: {total_bytes}')


def render(catalog, sources, ffmpeg, rebuild=True, foley=None):
    entries = catalog['effects']
    packed = ROOT/'arttools/packed_manifest.json'
    manifest = json.loads(packed.read_text())
    index = {row['path']: row for row in manifest}
    output = {}
    retained_bytes = 0
    for key, entry in entries.items():
        target = ROOT/'game/art/fx'/(key+'.wav')
        if not re.fullmatch(r's_[a-z0-9_]+', key) or entry['path'] != target.relative_to(ROOT).as_posix():
            raise ValueError(key)
        kind = entry['origin']['kind']
        if kind in ('field-recording', 'recorded-mix') or (sources is None and kind != 'cc0-foley'):
            if digest(target) != entry['sha256']:
                raise ValueError('Unverified retained effect ' + key)
            retained_bytes += target.stat().st_size
            continue
        rate = entry['sampleRate']
        if rate not in (12000, 16000, SR):
            raise ValueError('Unsupported sample rate for ' + key)
        parts = []
        directory = foley if foley and entry['origin']['kind'] == 'cc0-foley' else sources
        for layer in entry['origin']['layers']:
            path = directory / layer['file']
            if path.resolve().parent != directory.resolve() or digest(path) != layer['sourceSHA256']:
                raise ValueError('Wrong original for ' + key)
            source = decode(path, ffmpeg, rate)
            cutoff = entry['preparation'].get('lowPassHz')
            if cutoff:
                source = signal.sosfilt(signal.butter(2, cutoff, fs=rate, output='sos'), source)
            parts.append((layer, source))
        pcm = mix(parts, entry['preparation']['peakCeilingDBFS'], rate,
                  entry['preparation'].get('crossfadeSamples', 0))
        stream = io.BytesIO()
        wavfile.write(stream, rate, pcm)
        data = stream.getvalue()
        sha = hashlib.sha256(data).hexdigest()
        if rebuild and sha != entry['sha256']:
            raise ValueError('Reproduction mismatch for ' + key)
        output[target] = data
        level = pcm.astype(float)/32768
        entry.update(sampleRate=rate, channels=1, duration=round(len(pcm)/rate, 6),
                     bytes=len(data), sha256=sha,
                     samplePeakDBFS=round(20*math.log10(np.max(abs(level))), 3),
                     rmsDBFS=round(20*math.log10(np.sqrt(np.mean(level*level))), 3))
        index[entry['path'][5:]].update(size=len(data), sha256=sha)
    script = ROOT/'game/src/audio/audio.js'
    text = script.read_text(encoding='utf-8')
    region, = re.findall(r'  const SAMPLES = (\{.*?\});', text, flags=re.S)
    timing = {key: row['duration'] for key, row in entries.items()}
    if timing.keys() != json.loads(region).keys():
        raise ValueError('Invalid effects inventory')
    check_effect_size(retained_bytes + sum(map(len, output.values())))
    for target, data in output.items():
        target.write_bytes(data)
    script.write_text(text.replace(region, json.dumps(timing, indent=2).replace('\n', '\n  ')),
                      encoding='utf-8', newline='\n')
    for path, obj in [(packed, manifest), (HERE/'effects.json', catalog)]:
        path.write_text(json.dumps(obj, indent=2)+'\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path, nargs='?', help='Original sources. Omit to render only --foley.')
    parser.add_argument('--foley', type=Path, help='Approved door and gallop WAV directory (defaults to sources)')
    parser.add_argument('--ffmpeg', default='ffmpeg')
    args = parser.parse_args()
    if not args.sources and not args.foley:
        parser.error('Provide original sources or --foley')
    render(json.loads((HERE/'effects.json').read_text(encoding='utf-8')), args.sources, args.ffmpeg, foley=args.foley)
