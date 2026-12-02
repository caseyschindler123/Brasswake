"""Restore the two painted female standing rear-quarter cloth/leather shoulder underlays."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image


# Native silhouette starts and the hair-occluded interval for each successive
# row. Both left/right views mirror this same standing NE painting.
TRACES = {
    "tunic": (16, [(9,9,10),(7,7,10),(5,6,10),(4,6,10),(3,6,10),(3,6,9),
                   (3,6,9),(3,6,9),(3,6,9),(3,6,8),(3,6,7)]),
    "leather": (16, [(10,10,12),(8,8,12),(6,7,12),(4,7,12),(3,7,12),(3,7,12),
                     (3,7,12),(3,7,11),(4,7,11),(4,7,10),(4,8,10)]),
}

SOURCES = {
    "tunic": "0dbd4dd090952b61f8667fa30d8447df9bb5bd8405b66910fa7e6a6a175b2afe",
    "leather": "fc4bf36c699805682fee60be4d4cb801bf58a5754c8bb08961aeb4da95824336",
}


def restore(metadata, source, output):
    records={}
    for family,(first,rows) in TRACES.items():
        entry=metadata["static"][family]["idle"]["67"]
        image_path=Path(entry["file"])
        digest=hashlib.sha256((source/image_path).read_bytes()).hexdigest()
        if digest!=SOURCES[family]:
            raise ValueError(f"The registered {family} standing source changed. Check the native trace before refitting.")
        original=Image.open(source/image_path).convert("RGBA")
        page=np.asarray(original).copy()
        x,y,w,h=entry["r"]
        mx,my,mw,mh=entry["m"]
        assert (mw,mh)==(w,h)
        color=page[y:y+h,x:x+w]
        mask=page[my:my+h,mx:mx+w]
        before=color.copy()
        for row,(left,start,end) in enumerate(rows,first):
            live=np.flatnonzero(before[row,:,3]>=64)
            if not len(live):continue
            # The old hair section crosses real garment on this row. Continue
            # the adjacent painted fabric across just that section. Exposed cloth,
            # end shading and antialiased outer shoulder retain their source RGB.
            donor_right=min(end+3,live[-1])
            for xx in range(left,int(live[-1])+1):
                if before[row,xx,3]<32:continue
                if start<=xx<=end:
                    donor=end+1+(end-xx)%max(1,donor_right-end)
                    donor=min(donor,int(live[-1]))
                    color[row,xx,:3]=before[row,donor,:3]
                # Legacy color and component channels labelled much of the actual
                # sleeve as a ponytail. Preserve all other material ownership.
                category=round(mask[row,xx,0]/24)
                if category in (4,10) or start<=xx<=end:
                    mask[row,xx,:3]=(24 if family=="tunic" else 72,0,24)
        dest=output/image_path
        dest.parent.mkdir(parents=True,exist_ok=True)
        Image.fromarray(page).save(dest,"WEBP",lossless=True,exact=True,method=6)
        records[family]={"source":image_path.as_posix(),"sourceSHA256":digest,
                         "outputSHA256":hashlib.sha256(dest.read_bytes()).hexdigest(),
                         "changedColorPixels":int(np.any(before!=color,axis=2).sum())}
    return records


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("metadata",type=Path)
    p.add_argument("source",type=Path)
    p.add_argument("output",type=Path)
    args=p.parse_args()
    if args.source.resolve()==args.output.resolve():p.error("Use a separate output directory")
    meta=json.loads(args.metadata.read_text().split("=",1)[1].strip().rstrip(";"))
    print(json.dumps(restore(meta,args.source,args.output),indent=2))
