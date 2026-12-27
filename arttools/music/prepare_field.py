"""Restore the field recordings from private, hashed audio inputs."""

import argparse
from array import array
from hashlib import sha256
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np
from scipy import signal, ndimage as nd
from scipy.special import expit


RATE = 22050
HANDLE = round(0.30 * RATE)
CATALOG = Path(__file__).with_name("field.json")


def decode(ffmpeg, path, highpass):
    pcm = subprocess.check_output([
        ffmpeg, "-loglevel", "fatal", "-i", str(path), "-ac", "1", "-ar", str(RATE),
        *(["-af", f"highpass=f={highpass}"] if highpass else []), "-f", "f32le", "pipe:1"
    ])
    data = array("f", pcm)
    if sys.byteorder != "little":
        data.byteswap()
    return data


def foreground(samples):
    # Match the body of the call without boosting noise in the quiet gaps.
    windows = np.lib.stride_tricks.sliding_window_view(samples, round(.04 * RATE))[::110]
    return np.quantile(np.sqrt(np.mean(windows ** 2, axis=1)), .96)


def taper(axis, start, end, width):
    return expit((axis - start) / width) * expit((end - axis) / width)


def clean_bird(samples, clip):
    """Keep the original phase. Estimate background separately for each frequency."""
    recipe = clip["isolation"]
    cutoff = clip["highpass"]
    sos = signal.butter(6, cutoff, fs=RATE, btype="highpass", output="sos")
    filtered = signal.sosfiltfilt(sos, np.asarray(samples, dtype=float))
    f, t, spectrum = signal.stft(filtered, RATE, nperseg=512, noverlap=448)
    power = nd.gaussian_filter(abs(spectrum) ** 2, (1., 1.55))
    floor = nd.gaussian_filter1d(np.quantile(power, .25, axis=1), 1.5)[:, None]
    if not np.isfinite(power).all() or power.max() < 1e-16:
        raise ValueError("Missing or invalid bird audio")
    contrast = 10 * np.log10((power + 1e-18) / (floor + 1e-18))
    level = 10 * np.log10(np.maximum(1e-18, power / power.max()))
    threshold, slope, depth, softness = recipe.get("gate", [6, 1.9, 32, 3.5])
    mask = expit((contrast - threshold) / slope) * expit((level + depth) / softness)
    # A long trill can occupy the same frequencies throughout the recording.
    # Leave some of its sustained energy inside the selected band.
    sustain = recipe.get("sustain", 0)
    mask = (1 - sustain) * mask + sustain * expit((level + depth) / softness)
    low, high, width = recipe["band"]
    if "opening" in recipe:
        lift, until, transition = recipe["opening"]
        low += lift * expit((until - t) / transition)
    mask *= taper(f[:, None], low, high, width)
    if "window" in recipe:
        mask *= taper(t, *recipe["window"])
    if "exclude" in recipe:
        start, end, fade, bottom, top, edge = recipe["exclude"]
        mask *= 1 - .965 * taper(t, start, end, fade) * taper(f[:, None], bottom, top, edge)
    mask = nd.gaussian_filter(nd.maximum_filter(mask, size=(3, 3)), (1.3, 1.7))
    _, result = signal.istft(spectrum * (.001 + .999 * mask), RATE, nperseg=512, noverlap=448)
    result = result[:len(samples)]
    for head, duration in ((True, .12), (False, .20)):
        fade = round(RATE * duration)
        window = np.sin(np.linspace(0, np.pi / 2, fade)) ** 2
        if head:
            result[:fade] *= window
        else:
            result[-fade:] *= window[::-1]
    body = foreground(result)
    if body < 1e-9:
        raise ValueError("No foreground left after isolation")
    gain = min(10 ** (recipe["foregroundDb"] / 20) / body,
               10 ** (-4 / 20) / np.max(abs(result)))
    return np.rint(result * (32767 * gain)).astype("<i2").tobytes()


def cut(audio, clip):
    start = round(clip["start"] * RATE)
    size = round(clip["seconds"] * RATE)
    overlap = round(clip["crossfade"] * RATE)
    if size < RATE or size > 8 * RATE or start < 0 or start + size + overlap > len(audio):
        raise ValueError(f"Invalid source interval {clip}")
    samples = list(audio[start:start + size])
    if not overlap:
        return clean_bird(samples, clip)
    # The end continues into the head while the beginning fades up.
    for i in range(overlap):
        angle = .5 * math.pi * i / (overlap - 1)
        samples[i] = (audio[start + size + i] * math.cos(angle)
                      + samples[i] * math.sin(angle))
    rms = math.sqrt(sum(x * x for x in samples) / size)
    gain = min(10 ** (-24 / 20) / rms, 10 ** (-4 / 20) / max(map(abs, samples)))
    # Give the runtime a complete period inside the MP3 decoder boundaries.
    samples = samples[-HANDLE:] + samples + samples[:HANDLE]
    raw = array("h", (round(x * gain * 32767) for x in samples))
    if sys.byteorder != "little":
        raw.byteswap()
    return raw.tobytes()


def encode(ffmpeg, pcm, output):
    subprocess.run([
        ffmpeg, "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE),
        "-ac", "1", "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "40k",
        "-id3v2_version", "0", "-write_xing", "1", str(output)
    ], check=True, input=pcm)


def verify_bird(ffmpeg, dest, clip):
    # Decode the exported MP3 so encoder padding and gain count in the check.
    samples = np.asarray(decode(ffmpeg, dest, None), dtype=float)
    size = round(RATE * clip["seconds"])
    if abs(len(samples) - size) > .003 * RATE or not np.isfinite(samples).all():
        raise ValueError(f"Invalid recording duration or data in {dest.name}")
    level = foreground(samples[:size])
    if (level <= 0 or abs(20 * math.log10(level) - clip["isolation"]["foregroundDb"]) > 1
            or np.max(abs(samples)) >= 1):
        raise ValueError(f"Invalid bird level in {dest.name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--output", type=Path,
                        default=CATALOG.resolve().parents[2] / "game" / "art" / "field")
    args = parser.parse_args()
    output = args.output
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    rendered = {}
    with tempfile.TemporaryDirectory() as scratch:
        for key, source in catalog["sources"].items():
            path = args.originals / source["file"]
            if sha256(path.read_bytes()).hexdigest() != source["sha256"]:
                raise ValueError(f"Source mismatch for {key}")
            decoded = {}
            for name, clip in catalog["clips"].items():
                if clip["source"] != key:
                    continue
                hz = clip["highpass"] if clip["crossfade"] else None
                if hz not in decoded:
                    decoded[hz] = decode(args.ffmpeg, path, hz)
                audio = decoded[hz]
                dest = Path(scratch) / (name + ".mp3")
                encode(args.ffmpeg, cut(audio, clip), dest)
                if not clip["crossfade"]:
                    verify_bird(args.ffmpeg, dest, clip)
                data = dest.read_bytes()
                if sha256(data).hexdigest() != clip["sha256"]:
                    raise ValueError(f"Prepared file mismatch for {name}")
                rendered[dest.name] = data
    if len(rendered) != len(catalog["clips"]):
        raise ValueError("Unresolved field recording")
    output.mkdir(parents=True, exist_ok=True)
    for filename, data in rendered.items():
        (output / filename).write_bytes(data)
    print(f"Verified and restored {len(rendered)} recordings")


if __name__ == "__main__":
    main()
