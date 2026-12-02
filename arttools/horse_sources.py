"""Verify private horse paintings against the committed review receipts."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STUDY = ROOT / 'character-studies/horse-herd'


def verify(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Horse source does not match the reviewed receipt: {path}')


def verify_bay(archive):
    receipt = json.loads((ROOT / 'arttools/mount_art_inputs.json').read_text())
    images = dict(receipt['inputs'], **{'painted-source.png': receipt['southeastPainting'],
                                        'southeast.webp': receipt['southeastStrip']})
    for filename, expected in images.items():
        verify(archive / 'bay' / filename, expected)
    for filename, expected in receipt['rigMeasurements'].items():
        verify(STUDY / 'bay' / filename, expected)


def verify_herd(archive):
    receipt = json.loads((STUDY / 'manifest.json').read_text())
    verify(ROOT / 'game/art/mount/painted-bay.webp', receipt['template'])
    for breed in receipt['breeds']:
        verify(archive / 'paint' / (breed['id'] + '.png'), breed['sourceSha256'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-archive', required=True, type=Path)
    archive = parser.parse_args().source_archive.resolve()
    verify_bay(archive)
    verify_herd(archive)
    print('Verified 17 private source rasters, five registered rig files and the packed bay.')
