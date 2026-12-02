"""Check the painted hoof against a moving world tile after WebP encoding."""
import json
from pathlib import Path
import unittest

import numpy as np
from PIL import Image, ImageFilter

from mount_contacts import BAND_TOP, BAND_BOTTOM, SOLE_X, SUBFRAMES, TILE, VECTORS, WINDOWS, sole_and_rows

GAME = Path(__file__).resolve().parents[1] / 'game'


def measured_offset(cell, band, sole, mask):
    # Match actual shoe colors, without consulting the packer's deformation.
    ys, xs = np.indices(mask.shape)
    use = mask & (cell[:, :, 3] > 140) & (ys <= sole[1]) & (ys >= sole[1] - 4)
    ys, xs = np.where(use)
    if len(xs) < 5:
        raise AssertionError('Too few painted pixels to track this hoof')
    dy, dx = np.mgrid[-34:35, -31:32]
    cy = np.clip(ys[:, None, None] - BAND_TOP + dy, 0, band.shape[0] - 1)
    cx = np.clip(xs[:, None, None] + dx, 0, band.shape[1] - 1)
    delta = np.abs(band[cy, cx] - cell[ys, xs][:, None, None, :])
    costs = delta.mean(axis=(0, 3))
    # Translucent edge pixels blend with a crossing leg. The opaque core
    # disambiguates two light stockings that have similar edge colors.
    opaque = cell[ys, xs, 3] >= 250
    if np.count_nonzero(opaque) >= 5:
        costs += delta[opaque].mean(axis=(0, 3))
    iy, ix = np.unravel_index(costs.argmin(), costs.shape)
    return np.array([dx[iy, ix], dy[iy, ix]])


class PaintedHorse(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = (GAME / 'src/artmount.js').read_text()
        cls.art = json.loads(source.split('const MountArt = ')[1].split(';')[0])
        cls.atlas = Image.open(GAME / 'art' / cls.art['image']).convert('RGBA')

    def test_resting_edges(self):
        for row in range(5):
            cell = self.atlas.crop((0, row * 152, 168, (row + 1) * 152))
            pixels = np.asarray(cell)
            rgb = pixels[:, :, :3].astype(int)
            edge = (np.asarray(cell.getchannel('A').filter(ImageFilter.MinFilter(3))) < 48) & (pixels[:, :, 3] > 35)
            pale = (rgb.min(axis=2) > 175) & (np.ptp(rgb, axis=2) < 26)
            self.assertLessEqual(np.count_nonzero(edge & pale), 1, f'Pale outline in view {row}')

    def test_world_space_support(self):
        fit = self.art['groundBand']
        height = BAND_BOTTOM - BAND_TOP
        for row in range(5):
            for gait, name in enumerate(('walk', 'gallop')):
                for lo, hi in WINDOWS[gait]:
                    positions = []
                    for pose in range(lo, hi):
                        col = 1 + gait * 8 + pose
                        cell = self.atlas.crop((168 * col, 152 * row, 168 * (col + 1), 152 * (row + 1)))
                        sole, mask, _ = sole_and_rows(cell, SOLE_X[row][gait][pose])
                        for sub in range(SUBFRAMES):
                            index = ((row * 2 + gait) * 8 + pose) * SUBFRAMES + sub
                            x = index % fit['columns'] * 168
                            y = fit['start'] + index // fit['columns'] * height
                            band = np.asarray(self.atlas.crop((x, y, x + 168, y + height)), dtype=float)
                            offset = measured_offset(np.asarray(cell, dtype=float), band, sole, mask)
                            phase = (pose + (sub + .5) / SUBFRAMES) / 8
                            positions.append(sole + offset + VECTORS[row] * self.art['stride'][name] * TILE * phase)
                    if row == 2:
                        self.assertTrue(all(abs(point[1]-116) <= 1 for point in positions))
                    spread = max(np.linalg.norm(a - b) for a in positions for b in positions)
                    self.assertLess(spread, 2, (row, name, lo, spread))


if __name__ == '__main__':
    unittest.main()
