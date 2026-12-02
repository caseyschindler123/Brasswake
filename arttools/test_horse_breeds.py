"""Verify the ten finished sheets, including the colored pixels of planted hooves."""
import argparse
import json
import sys
import unittest
import hashlib
from pathlib import Path
import numpy as np
from PIL import Image

from horse_sources import verify_bay, verify_herd
from test_mount_contacts import GAME, PaintedHorse as BayChecks

STUDY=GAME.parent/'character-studies/horse-herd'

class Herd(unittest.TestCase):
    def test_all_packed_breeds(self):
        manifest=json.loads((STUDY/'manifest.json').read_text())
        self.assertEqual(len({b['id'] for b in manifest['breeds']}),10)
        BayChecks.setUpClass()
        for b in manifest['breeds']:
            with self.subTest(breed=b['id']):
                path=GAME/'art/mount/herd'/(b['id']+'.webp')
                self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),b['sha256'])
                with Image.open(path) as sheet:
                    atlas=sheet.convert('RGBA')
                self.assertEqual(atlas.size,(2856,3990))
                # Search the actual encoded shoe pigment for all 40 support windows.
                check=BayChecks('test_world_space_support')
                check.atlas=atlas
                check.test_world_space_support()
                for row in range(5):
                    for col in range(17):
                        x=col*168;y=row*152
                        body=np.asarray(atlas.crop((x,y,x+168,y+152)))[:,:,3]
                        y+=manifest['tackY']
                        gear=np.asarray(atlas.crop((x,y,x+168,y+152)))[:,:,3]
                        solid=gear>128
                        self.assertGreater(np.count_nonzero(solid),65,(row,col))
                        self.assertGreater(np.mean(body[solid]>40),.78,(row,col))
                        # The tack remains confined to the upper body. Both
                        # states share the exact same lower-leg pixels.
                        sy=BayChecks.art['registration'][row][col][1]
                        self.assertLess(np.where(solid)[0].max(),sy+53,(row,col))

if __name__=='__main__':
    parser=argparse.ArgumentParser(add_help=False)
    parser.add_argument('--source-archive',type=Path)
    options,arguments=parser.parse_known_args()
    if options.source_archive:
        verify_bay(options.source_archive.resolve())
        verify_herd(options.source_archive.resolve())
    unittest.main(argv=[sys.argv[0],*arguments])
