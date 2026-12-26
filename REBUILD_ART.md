# Rebuild Brasswake art

Use the [artwork index](game/docs/ARTWORK.md) to locate originals, comparison files and packed outputs.

Human fit and mount changes start in the [character register](game/docs/character-assets/README.md). The original body-pack stage below covers base-kit replay. Current fitted identities, arm layers and horse atlases have separate production inputs.

The repository owns the game source, packed art, pipeline and master context docs in `game/docs/`. This released-game pipeline reads its raw art from an external source archive. For human and mounted art follow the [sprite production handbook](game/docs/character-assets/SPRITE_PRODUCTION.md#files-and-reproducibility) and verify the private inputs before repacking. Existing art is never regenerated to fix a pipeline defect.

The commands below verify the art pipeline; they are not the complete release gate or a requirement for every cosmetic edit. Choose current release checks using [05_CODING_WORKFLOW.md](game/docs/05_CODING_WORKFLOW.md). Use the scope-based implementation and canonical criteria. A coordinate/anchor change has broader risk than an isolated decorative recolor; retain affected integrity and opened captures.

## Replay the legacy base pack

From the root of your local checkout, set `$rawArchive` to the read-only source archive. Create a local Python environment using [the pinned art dependencies](arttools/requirements.txt). The original example below uses the repository’s ignored `work/.venv-live/` environment.

```powershell
$rawArchive = '<path to the raw art archive>'
work/.venv-live/Scripts/python.exe -I arttools/build_art.py $rawArchive
work/.venv-live/Scripts/python.exe -I arttools/test_arttools.py
work/.venv-live/Scripts/python.exe -I arttools/verify_art.py --manifest arttools/packed_manifest.json
cd game
node build.js
npm test
```

The engine/content test prints `ALL GOOD` on success. Node and Git are also required. Use Pillow 12.0.0 for replay. Pillow 13 can change encoded bytes.

## Inputs and outputs

| Data | Location |
|---|---|
| Raw master | External source archive supplied as the command argument. Current legacy sheets go in `kit/out/`. |
| Master prompts and image script | `kit/art_prompts.json` and `kit/make_art.py` in that archive |
| Read-only prompt snapshot | `art/base/art_prompts.json` |
| Historical cut metadata | `art/sliced/manifest.json` |
| Working slices | ignored `work/sliced/` |
| Extracted legacy ZIPs | one new folder per ZIP under ignored `work/extracted/` |
| Packed output | committed `game/art/` |
| Generated coordinates | `game/src/artdata.js`, `artdojo.js`, `artbody.js`, `artkit.js` |
| Build logs and selected raw-input paths/hashes | ignored `work/build-art/` |
| Accepted local hashes and image dimensions | `arttools/packed_manifest.json` |
| Old live hash reference | `arttools/live_manifest_1795364400-6a70.json` |

`game/art/fonts/` and `game/art/mu/` are source assets. The pipeline does not process them and verifies their hashes after running. `node build.js` creates `game/dist/`, writes its HTML and copies the [selected art](game/character-package.cjs) into `game/dist/art/`. The [build](game/build.js) filters historical character banks before hashing, copying and writing the offline inventory. It rejects retired art in the selected files. Keep the comparison banks in source.

## Pipeline

`build_art.py` checks all required sheets before starting. It searches recursively, prefers current `kit/out`, then `out`, and places test copies last. Reference and replaced files are excluded. The selected PNG paths are frozen in an index shared by every stage; no raw file is copied or modified.

1. `slice.py`: replay the manifest's boxes into working pieces, applying original alpha cleanup. Preserve recorded foot points, cell indices and other metadata. Whole backgrounds/ground, portrait quarters and mountain ranges keep their original handling. Mountain records contain final dimensions rather than crop boxes, so cleanup is repeated and its dimensions checked. Supported new IDs absent from the manifest use detection.
2. `ui_pack.py`: menu frames, buttons, ornaments and textures in `game/art/ui/`.
3. `pack.py`: main atlases, portraits, backdrops, ground, icons and coordinates. The historical C, X and Y building sheets are excluded from the rebuild. This includes the later 64-creature extension from `creature_manifest.json`: the original base atlases are decoded, extended and re-encoded in the original order, and the new coordinates are merged.
4. `dojo_pack.py`: objects in `game/art/dj/`, prizes in `game/art/i/` and Sorrel’s note in `game/art/bg/`. The [roster](game/src/character_roster.js) and [identity renderer](game/src/character_identity.js) resolve the field fighters. Measured rooms use modular construction in place of the archived hall paintings.
5. `body_pack.py`: measures legacy bodies, hair, beards, head gear and paper-doll anchors for `artbody.js`. Writes weapons to `game/art/hb/wx.webp` and equipment icons to `game/art/i/hq1.webp` through `hq32.webp`. Existing stride and hood cleanup are retained.
6. `kit_pack.py`: Tallyport interior textures, furniture and wall pieces in `game/art/kit/k1.webp`.

Required raw IDs are listed in `build_art.py` and returned by `required_inputs()`:

- Main slicing uses the active crop records. Retired C01–22, X01–02, Y01–08, DX01–02, DI01–08, DJ01–02 and S04 stay in the historical inputs.
- UI: UI01-04, UJ01-02, UK01-02 (8).
- Dojo preflight requires DS01–37, DP01, DH01 and DJ03. Follow [required_inputs()](arttools/build_art.py) even though the script header lists only the three sheets [dojo_pack.py](arttools/dojo_pack.py) opens directly.
- Body: HW01-50, HR01-50, HA01-30, HK01-10, HP01-10, HH01-12, HF01-06, HM01-06, HX01-02, HI01-02 (178).
- Kit: KT02, KT04-06, KF01, KW01 (6); KT01/03 are present but not consumed.
- Later creatures: MW01-08, ML01-04, MR01-02, MP01-02 and fallen MWD01-08, MLD01-04, MRD01-02, MPD01-02 (32 sheets, 64 creatures). The historical manifest's fallen_sheet labels use MW01D, but the files and original extension tool use MWD01.

The preflight reports missing inputs by packer before writing. The archived pass-12 receipts identify the intended HW01 and HR01 sheets when older test copies are present.

Standalone slice usage keeps the original outline switch:

```powershell
python -I arttools/slice.py "<raw folder>" work/sliced new --manifest art/sliced/manifest.json
```

`BW_OUT`, `BW_SLICED`, `BW_JS`, `BW_DOJO_JS`, `BW_BODY_JS` and `BW_METHOD` remain supported; `BW_KIT_JS` and `BW_RAW` are available too. A standalone main pack needs `BW_RAW` pointing to the raw folder for the creature extension. Directory overrides need no trailing slash. Defaults resolve from the scripts' location, independently of the working directory. The entry point confines outputs to the repo and working slices to ignored `work/`.

## Replay the owning packer for newer art

- [Diagonal dungeon art](arttools/dungeon_diagonal_art.cjs) with [crop receipt](arttools/dungeon_diagonal_inputs.json). Use the repo-pinned Playwright Chromium and the original archived sheets. [Dungeon art direction](game/docs/03_ART_STYLE.md#diagonal-dungeon-materials)
- [Painted outdoor approaches and direction boards](arttools/surface_art.py) with [source receipt](arttools/surface_art_inputs.json). Retained independent dungeon terrain, props and creature cuts use [the dungeon kit packer](arttools/dungeon_art.py). The former interior portal paintings and flat gate atlas are historical.
- [Walk-in estate registration](arttools/walk_in_estate_art.cjs) reads the archived facades and emits only geometry. Keep the 33 blueprint registrations, traces, heights and legacy door metadata. [Estate fixtures](arttools/estate_art.cjs) rebuild the retained soil and grain. The diagonal renderer draws physical stall rails. Archive recipes and the [perimeter kit receipt](arttools/estate_fence_source.json) document the old images. Build validation rejects the retired facade, fence and stable-kit output paths. [Measured estate materials](game/docs/03_ART_STYLE.md#buildings-homes-places)
- [Creature Animation](game/docs/CREATURE_ANIMATION.md) gives the native directional and illustrated motion rebuild commands and required source receipts.
- [Sprite production](game/docs/character-assets/SPRITE_PRODUCTION.md#files-and-reproducibility) covers people, outfits, equipment and mounts. Check [template recovery](game/docs/character-assets/template-recovery.md) before replay.

Keep the source and generated paths listed by each packer. The legacy base pack and these newer packers cover different inputs. Use the [packed integrity checker](arttools/check_packed_art.js) on the final committed inventory.

The world packer prunes the former palace, temple and city gate skyline cuts from the landmark atlas and keeps the lighthouse. The retired output guard also rejects the old dojo hall JPEGs and DJ01, DJ02 and S04 backdrops. Use archived inputs for provenance and the active packers for shipping outputs. [Retired art guard](game/retired-art.js)

## Validation and baseline

`verify_art.py` uses `packed_manifest.json` by default and lists exact, missing, extra and different files. Select the old live reference explicitly:

```powershell
python -I arttools/verify_art.py --manifest arttools/live_manifest_1795364400-6a70.json --report arttools/rebuild_comparison.json
```

A replay of unchanged inputs should reproduce the applicable generated coordinate file byte for byte. Use saved hashes as well as `git diff -- game/src/art*.js`. Check image dimensions against the original packer geometry; a matching image hash also proves matching dimensions. Any missing art, changed coordinates or changed geometry is a pipeline defect to fix, without editing or regenerating raw images.

The old live manifest has hashes and byte sizes but no dimensions or image bytes. No direct live pixel difference can be measured from that alone. The accepted local manifest includes dimensions for future checks. `--reference-art <folder>` is supported when actual baseline images are available: reference hashes must match, then equal-size images are decoded to RGBA and the maximum channel difference (0-255), per-channel maxima and changed-pixel count are reported.

Serve and inspect the actual build at 390×720 and on desktop. From game run npm run build and npm run dev using a disposable browser profile. Use [player checks](game/docs/BROWSER_DEVELOPMENT.md) to capture the intended scene. Inspect missing art, sprite alignment, facing, console and network errors.

## Rules

- Raw art, master prompts and the image script are not changed by the rebuild. Never rename output files or commit raw art or sliced pieces.
- Keep `work/`, `node_modules/` and `game/dist/` ignored.
- New image requests use the existing image script directly. Start with a small test kit; obtain Casey's go-ahead before a paid full run. Ask before changing `art_prompts.json`, the script's model or quality settings.
- Do not start an image run to settle a packing mismatch. Never put API keys in files or chat.
- Commit intended files after validation and context updates. Follow [publication controls](game/docs/05_CODING_WORKFLOW.md#commit-ci-and-publication). Keep raw art out of CI.

## Decision log

- 2026-12-26. Separate the legacy input checks from the files read by each packer and the art selected for the public build.
