# Cloth Hood fit on the worn character

Casey selected the original Cloth Hood face opening and shoulder wrap, then identified a projecting hem in the rear diagonal. The restored fit preserves the archived face opening and adjusts the lower folds in the two mirrored rear diagonals. Casey approved the revised drape in chat on December 2, against card revision `2569ac9479c98534`.

## Sources and registration

Start with the six profile pages and `atlas.json` from `four-headwear-fits` and the reviewed coif production packet. Use the archived rect, offset and fitted size for each hood tile. A packed rect locates the source pixels inside the atlas. Its offset locates the tile on the body registration plane. Inspect the worn result after both transforms. The standard woman's archived frontal shell is 87 pixels wide. The rejected fit measured 110 pixels in that comparison.

The six profiles share six views each. Thirty shell tiles and six front-quarter lining tiles reproduce the original source pixels. Each of the six remaining shell tiles supplies both rear diagonals. The renderer mirrors the authored projection. The other 522 registered layers retain their pixels and fit.

## Shoulder contact and layer order

For each rear-quarter fit, use the actual wearer outline in `character-studies/production/guides/coif-worn-shoulder-edges.json` on the 192 × 176 registration plane. Preserve the upper 64 percent of the source. Bend the outer folds down and inward below it. At rows 123 and below, the lowest pixel above half opacity in each qualifying hem column must land within the measured shoulder span at that row. The packer checks the six authored profiles against their own outlines.

On front diagonals, paint the archived lining behind the wearer and the outer shell over the compressed hair. On side views, admit compressed strands only in columns supported by the painted hood. The wearer supplies the hair and skin colors. The hood and its lining share their own material and cloth finish. Check the face opening, both temple edges, the point where the hair emerges and both shoulder ends in each paired capture.

## Proof

```json
{
 "rearQuarter": {
  "sourceCommit": "ed9b12bd395669f49c439e70bf0a95c3ae64b758",
  "registrationPx": [192, 176],
  "axes": "Upper left origin, x right, y down",
  "hemCheckFromYInclusive": 123,
  "opaqueWhenAlphaAbove": 128,
  "testedProfiles": 6,
  "headings": ["NE", "NW"],
  "rule": "Compare the lowest qualifying hem pixel to this wearer's shoulder span at that same row",
  "visibility": "Approved in chat on December 2 at revision 2569ac9479c98534"
 }
}
```

The phone card `headwear-cloth-hood` revision `2569ac9479c98534` includes 18 woman/man comparisons at town size and enlarged, three dedicated before-and-after rear shoulders and six movement strips. The strips cover both rear diagonals and eight authored phases for each gait. The three comparisons use the restored original projecting hem as their immediate baseline. The older card and its review note remain available as history. [Open the rear shoulder comparison](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review?item=headwear-cloth-hood&sample=Rear-quarter%20shoulder%20drape%20%C2%B7%20standard).
