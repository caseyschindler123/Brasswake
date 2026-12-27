"""Restore the approved field recordings from private, hashed audio inputs."""

import argparse
from array import array
from hashlib import sha256
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile


RATE = 22050
HANDLE = round(0.30 * RATE)
CATALOG = Path(__file__).with_name("field.json")


def decode(ffmpeg, path, highpass):
    pcm = subprocess.check_output([
        ffmpeg, "-loglevel", "fatal", "-i", str(path), "-ac", "1", "-ar", str(RATE),
        "-af", f"highpass=f={highpass}", "-f", "f32le", "pipe:1"
    ])
    data = array("f", pcm)
    if sys.byteorder != "little":
        data.byteswap()
    return data


def cut(audio, clip):
    start = round(clip["start"] * RATE)
    size = round(clip["seconds"] * RATE)
    overlap = round(clip["crossfade"] * RATE)
    if size < RATE or size > 8 * RATE or start < 0 or start + size + overlap > len(audio):
        raise ValueError(f"Invalid source interval {clip}")
    samples = list(audio[start:start + size])
    if overlap:
        # The end continues into the head while the beginning fades up.
        for i in range(overlap):
            angle = .5 * math.pi * i / (overlap - 1)
            samples[i] = (audio[start + size + i] * math.cos(angle)
                          + samples[i] * math.sin(angle))
    else:
        for at_start, duration in ((True, .12), (False, .20)):
            fade = round(RATE * duration)
            for i in range(fade):
                samples[i if at_start else -1 - i] *= .5 - .5 * math.cos(math.pi * i / fade)
    rms = math.sqrt(sum(x * x for x in samples) / size)
    gain = min(10 ** (-24 / 20) / rms, 10 ** (-4 / 20) / max(map(abs, samples)))
    if overlap:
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
                hz = clip["highpass"]
                if hz not in decoded:
                    decoded[hz] = decode(args.ffmpeg, path, hz)
                audio = decoded[hz]
                dest = Path(scratch) / (name + ".mp3")
                encode(args.ffmpeg, cut(audio, clip), dest)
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
