# gait records

**Planned profession update · 14 December 2026.** Reid uses the existing run phase when more than four tiles behind the player during an escort. He matches Tamsin’s catch-up speed and switches to the normal walk as he approaches. No authored frames or measured offsets changed. The integrated teaching-bed and fishing journeys exercise his escort. Review revision `game/src` tree `57e43fa0c3e44d16614b6318a694638519e1624b`. See the [first-day checks](../plans/2026-12-14-profession-containers.md#arrival-and-first-day-revision--14-december). Phone checks use emulation.

The per-heading delays below describe the authored reference strips. The game advances its walk/run phase from distance travelled. Match the displayed frame to the authored phase before comparing the [front run](measurements/front-run.md), [jaw and nape](measurements/world-jaw-nape-20261201.md) or [moving shoulder](measurements/shared-cape-and-shoulder-fit.md).

[Register and conventions](README.md)

For exposed arms and hands, use the [native gait material guides and regression procedure](measurements/gait-arm-materials.md). The same motion can expose a forearm in the tunic and cover it in the robe.

## man walk · E

[man-walk-e](measurements/man-walk-e.md)

```json
{
 "id": "gait/man-walk-e",
 "group": "gait",
 "title": "man walk · E",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "E",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-e.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-walk-e",
   "revision": "ef33818b4ab191ba"
  }
 ]
}
```

## man run · E

[man-run-e](measurements/man-run-e.md)

```json
{
 "id": "gait/man-run-e",
 "group": "gait",
 "title": "man run · E",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "E",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-e.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-e",
   "revision": "ed0a10c32eea9dc0"
  }
 ]
}
```

## man run · SE

[man-run-se](measurements/man-run-se.md)

```json
{
 "id": "gait/man-run-se",
 "group": "gait",
 "title": "man run · SE",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "SE",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-se.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-se",
   "revision": "45feea06dd7ef476"
  }
 ]
}
```

## man walk · S

[man-walk-s](measurements/man-walk-s.md)

```json
{
 "id": "gait/man-walk-s",
 "group": "gait",
 "title": "man walk · S",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "S",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-s.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "corrections-front-tunic-walk",
   "revision": "bd2ad515738777d5"
  },
  {
   "id": "asset:gait/man-walk-s",
   "revision": "49297057c4c70a87"
  }
 ]
}
```

## man run · S

[man-run-s](measurements/man-run-s.md)

```json
{
 "id": "gait/man-run-s",
 "group": "gait",
 "title": "man run · S",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "S",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-s.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-s",
   "revision": "63043141b9236569"
  }
 ]
}
```

## man walk · N

[man-walk-n](measurements/man-walk-n.md)

```json
{
 "id": "gait/man-walk-n",
 "group": "gait",
 "title": "man walk · N",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "N",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-n.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-walk-n",
   "revision": "13dd6b763a13a67f"
  }
 ]
}
```

## man run · N

[man-run-n](measurements/man-run-n.md)

```json
{
 "id": "gait/man-run-n",
 "group": "gait",
 "title": "man run · N",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "N",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-n.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-n",
   "revision": "3616ff1a5e670b9c"
  }
 ]
}
```

## man walk · SE

[man-walk-se](measurements/man-walk-se.md)

```json
{
 "id": "gait/man-walk-se",
 "group": "gait",
 "title": "man walk · SE",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "SE",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-se.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-walk-se",
   "revision": "b65db4d3fe559f02"
  }
 ]
}
```

## man walk · NE

[man-walk-ne](measurements/man-walk-ne.md)

```json
{
 "id": "gait/man-walk-ne",
 "group": "gait",
 "title": "man walk · NE",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "NE",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-ne.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-walk-ne",
   "revision": "59c18d824c071bd8"
  }
 ]
}
```

## man run · NE

[man-run-ne](measurements/man-run-ne.md)

```json
{
 "id": "gait/man-run-ne",
 "group": "gait",
 "title": "man run · NE",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "NE",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-ne.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-ne",
   "revision": "10802d28607cee6d"
  },
  {
   "id": "corrections-northeast-robe-run",
   "revision": "3e73c5afd91594f4"
  }
 ]
}
```

## man walk · W

[man-walk-w](measurements/man-walk-w.md)

```json
{
 "id": "gait/man-walk-w",
 "group": "gait",
 "title": "man walk · W",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "W",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-w.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-walk-w",
   "revision": "4396e93aa6ecd522"
  },
  {
   "id": "corrections-west-leather-walk",
   "revision": "9e06d1017182442e"
  }
 ]
}
```

## man walk · NW

[man-walk-nw](measurements/man-walk-nw.md)

```json
{
 "id": "gait/man-walk-nw",
 "group": "gait",
 "title": "man walk · NW",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "NW",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-nw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-walk-nw",
   "revision": "138083d1aee504f9"
  }
 ]
}
```

## man walk · SW

[man-walk-sw](measurements/man-walk-sw.md)

```json
{
 "id": "gait/man-walk-sw",
 "group": "gait",
 "title": "man walk · SW",
 "spec": {
  "body": "man",
  "motion": "walk",
  "heading": "SW",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-walk-sw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-walk-sw",
   "revision": "8aebcda25ec9a85a"
  }
 ]
}
```

## man run · W

[man-run-w](measurements/man-run-w.md)

```json
{
 "id": "gait/man-run-w",
 "group": "gait",
 "title": "man run · W",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "W",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-w.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-w",
   "revision": "7c0b7bfb17202fa1"
  }
 ]
}
```

## man run · NW

[man-run-nw](measurements/man-run-nw.md)

```json
{
 "id": "gait/man-run-nw",
 "group": "gait",
 "title": "man run · NW",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "NW",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-nw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-nw",
   "revision": "f0f762cf39c4e4f2"
  }
 ]
}
```

## man run · SW

[man-run-sw](measurements/man-run-sw.md)

```json
{
 "id": "gait/man-run-sw",
 "group": "gait",
 "title": "man run · SW",
 "spec": {
  "body": "man",
  "motion": "run",
  "heading": "SW",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/man-run-sw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/man-run-sw",
   "revision": "ae18b4e295657ad0"
  }
 ]
}
```

## woman walk · E

[woman-walk-e](measurements/woman-walk-e.md)

```json
{
 "id": "gait/woman-walk-e",
 "group": "gait",
 "title": "woman walk · E",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "E",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-e.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-walk-e",
   "revision": "9b40da4f89269ba4"
  }
 ]
}
```

## woman run · E

[woman-run-e](measurements/woman-run-e.md)

```json
{
 "id": "gait/woman-run-e",
 "group": "gait",
 "title": "woman run · E",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "E",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-e.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-e",
   "revision": "360c509afc6cdff2"
  }
 ]
}
```

## woman run · SE

[woman-run-se](measurements/woman-run-se.md)

```json
{
 "id": "gait/woman-run-se",
 "group": "gait",
 "title": "woman run · SE",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "SE",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-se.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-se",
   "revision": "bac68e8e01c8a154"
  }
 ]
}
```

## woman walk · S

[woman-walk-s](measurements/woman-walk-s.md)

```json
{
 "id": "gait/woman-walk-s",
 "group": "gait",
 "title": "woman walk · S",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "S",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-s.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "corrections-front-tunic-walk",
   "revision": "bd2ad515738777d5"
  },
  {
   "id": "asset:gait/woman-walk-s",
   "revision": "b462e5b462cd421c"
  }
 ]
}
```

## woman run · S

[woman-run-s](measurements/woman-run-s.md)

```json
{
 "id": "gait/woman-run-s",
 "group": "gait",
 "title": "woman run · S",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "S",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-s.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-s",
   "revision": "1769a591e1bbb5d5"
  }
 ]
}
```

## woman walk · N

[woman-walk-n](measurements/woman-walk-n.md)

```json
{
 "id": "gait/woman-walk-n",
 "group": "gait",
 "title": "woman walk · N",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "N",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-n.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-walk-n",
   "revision": "e353df440757ce40"
  }
 ]
}
```

## woman run · N

[woman-run-n](measurements/woman-run-n.md)

```json
{
 "id": "gait/woman-run-n",
 "group": "gait",
 "title": "woman run · N",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "N",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-n.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-n",
   "revision": "8133b03397d7ff96"
  }
 ]
}
```

## woman walk · SE

[woman-walk-se](measurements/woman-walk-se.md)

```json
{
 "id": "gait/woman-walk-se",
 "group": "gait",
 "title": "woman walk · SE",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "SE",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-se.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-walk-se",
   "revision": "6c0b6fc58a658c4c"
  }
 ]
}
```

## woman walk · NE

[woman-walk-ne](measurements/woman-walk-ne.md)

```json
{
 "id": "gait/woman-walk-ne",
 "group": "gait",
 "title": "woman walk · NE",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "NE",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-ne.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-walk-ne",
   "revision": "6607e839f2443543"
  }
 ]
}
```

## woman run · NE

[woman-run-ne](measurements/woman-run-ne.md)

```json
{
 "id": "gait/woman-run-ne",
 "group": "gait",
 "title": "woman run · NE",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "NE",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-ne.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-ne",
   "revision": "f505a92499ffdb6b"
  }
 ]
}
```

## woman walk · W

[woman-walk-w](measurements/woman-walk-w.md)

```json
{
 "id": "gait/woman-walk-w",
 "group": "gait",
 "title": "woman walk · W",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "W",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-w.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-walk-w",
   "revision": "e24273353b61d8a6"
  }
 ]
}
```

## woman walk · NW

[woman-walk-nw](measurements/woman-walk-nw.md)

```json
{
 "id": "gait/woman-walk-nw",
 "group": "gait",
 "title": "woman walk · NW",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "NW",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-nw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-walk-nw",
   "revision": "1370ea058e4a96e6"
  }
 ]
}
```

## woman walk · SW

[woman-walk-sw](measurements/woman-walk-sw.md)

```json
{
 "id": "gait/woman-walk-sw",
 "group": "gait",
 "title": "woman walk · SW",
 "spec": {
  "body": "woman",
  "motion": "walk",
  "heading": "SW",
  "sourceFrames": 8,
  "frameDelayMs": [
   130,
   130,
   130,
   130,
   130,
   130,
   120,
   130
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-walk-sw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-walk-sw",
   "revision": "a527f3b4aeaad465"
  }
 ]
}
```

## woman run · W

[woman-run-w](measurements/woman-run-w.md)

```json
{
 "id": "gait/woman-run-w",
 "group": "gait",
 "title": "woman run · W",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "W",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-w.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-w",
   "revision": "00a5d0de031f3e9f"
  }
 ]
}
```

## woman run · NW

[woman-run-nw](measurements/woman-run-nw.md)

```json
{
 "id": "gait/woman-run-nw",
 "group": "gait",
 "title": "woman run · NW",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "NW",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-nw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-nw",
   "revision": "f9f99c1466c3c717"
  }
 ]
}
```

## woman run · SW

[woman-run-sw](measurements/woman-run-sw.md)

```json
{
 "id": "gait/woman-run-sw",
 "group": "gait",
 "title": "woman run · SW",
 "spec": {
  "body": "woman",
  "motion": "run",
  "heading": "SW",
  "sourceFrames": 8,
  "frameDelayMs": [
   90,
   90,
   80,
   90,
   90,
   80,
   90,
   90
  ],
  "coordinates": "176 × 176 source cell. Ground (88,155), pixel centers from the upper left, x right, y down; screen-side L/R. Eight gameplay headings."
 },
 "requires": [
  "Compare head position, shoulder and upper arm through each frame",
  "Check planted foot and silhouette; verify mirrored headings",
  "Check exposed skin and sleeve dye on both arms at every authored phase."
 ],
 "fits": [
  "measurements/woman-run-sw.md",
  "measurements/gait-arm-materials.md"
 ],
 "sources": [
  "head",
  "gaitMaterials"
 ],
 "review": [
  {
   "id": "asset:gait/woman-run-sw",
   "revision": "358bc1466371e659"
  }
 ]
}
```
