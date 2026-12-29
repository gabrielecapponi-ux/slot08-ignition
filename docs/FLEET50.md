# Fleet 50 — professional surfaces and measured slot scale

All nine chassis have been rebuilt and the chassis IDs stay unchanged. Seven use modified licensed professional surfaces; the two sports prototypes have new original shells.

The release 49 procedural GT was compared under identical orthographic cameras and lighting with a newly authored prototype and a licensed professional body. The new procedural GT still had an inflated hood and unconvincing glazing, so it was rejected as the production basis. It remains an editable design study.

## Production directions

| ID | Model | Base and actual changes |
|---|---|---|
| 0 | GT-08 Club | CarConcept: continuous production surfaces, new paint and sponsor projection |
| 1 | RS Touring | CarConcept: taller cabin and extended hatchback profile |
| 2 | LM Prototipo | New low sports-prototype shell and integrated cockpit |
| 3 | Rally GT | SportsCar: higher cabin, rally ride height and revised rear profile |
| 4 | Berlinetta S | Ferrari 458: authored closed roof and matching shaped glazing |
| 5 | Endurance GT | CarConcept: lower cockpit and long-tail endurance silhouette |
| 6 | Targa R | Ferrari 458 open car, uniformly scaled with actual interior and glazing |
| 7 | Gruppo C88 | New long-tail enclosed sports prototype |
| 8 | Hypercar 09 | Yasutoshi Mori SportsCar professional control surfaces |

## Source attribution and exclusions

- **Ferrari 458 Italia**, vicent091036, CC BY 4.0 according to the official [Three.js media-license audit](https://github.com/mrdoob/three.js/issues/23089). Distributed in [Three.js r180](https://github.com/mrdoob/three.js/tree/r180/examples/models/gltf). Original [Sketchfab listing](https://sketchfab.com/3d-models/ferrari-458-italia-57bf6cc56931426e87494f554df1dab6) returned 404 at retrieval. Source GLB SHA256: `cafe3f48da6797aa9bde75ca768bc5b57db366575fd233e90df186ae988a876e`.
- **CarConcept**, Eric Chadwick / Darmstadt Graphics Group GmbH, [Khronos sample asset](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), CC BY 4.0. All original maps and license plates are removed; the Khronos marks excluded by the source license are not used in the adapted game model.
- **SportsCar**, Yasutoshi Mori, [official source repository](https://github.com/MirageYM/3DModels/tree/master/SportsCar), [CC BY 4.0 license](https://github.com/MirageYM/3DModels/blob/master/LICENSE).

These are modified adaptations, not claims of original authorship: uniform scale/orientation, neutral wheel pose, component separation, runtime physical materials, body variants, simplification and original game liveries. Attribution and license records are retained with the delivered sources. No photos supplied by the user have been located or represented as a source.

## Geometry and runtime contract

Professional bases are uniformly scaled to a measured 187mm wheelbase; their lateral axle spacing is preserved. The game reads actual tyre centres for wheel motion and fitting. `GT_tyre` contains all four tyre surfaces. Static calipers are separate from rotating `GT_wheel_spoke` and `GT_alloy_disc`. Only tyres use `MAT_vulcanized_rubber`; rubber grilles use a separate material so sidewall lettering cannot project onto the body.

`GT_body` and the real closed `GT_roof` use `MAT_lime_enamel`; transparent glazing uses `MAT_smoked_glass`. Targa rear deck surfaces are not falsely labelled as a roof. Source internals are reduced before exterior simplification; original editable masters retain the source surface fidelity. The final full fleet contains 697,147 triangles across all nine cars. Mobile models use fewer than 25,000 each, except Berlinetta/Targa below 30,000 to retain their complete windscreens and visible cockpit. The measured buffers and hashes are in `assets/fleet50/geometry.json` and `assets/mobile-fleet/fleet50-manifest.json`.

## Rebuild and editable masters

`assets/fleet50/sources.json` pins source URLs, licenses, retrieval dates and exact SHA256. Run `python3 scripts/art/fetch-fleet50.py` to fetch the three original data files into the default temporary staging directory; a changed upstream file fails its hash gate rather than silently changing the build. The generated `.blend` masters contain their actual mesh data and materials, not links to a temporary source file. Their textures, if any, are packed before delivery.

Blender stages: `fleet50_concept.py`, `fleet50_professional.py`, `fleet50_mori.py` adapt the licensed sources; `fleet50_variants.py` authors seven variants; `fleet50_prototypes.py` authors the two new sports prototypes. `fleet50_export.py` creates the full/mobile GLBs and reimports them. `export-livery48.mjs` derives the same decal triangles used by the runtime. `fleet50_preview.py` and `fleet50_turntable.py` render the shipped exported geometry, not a higher-fidelity substitute. Runtime GLBs remain texture-free; the shared racing atlas is installed identically in all preview masters.


## Final geometry and visual gates

- Blender export/reimport passed for all nine chassis. Final GLBs also pass the actual Three.js loader and `VehicleModels.read`/`modelFor` seat contract.
- All nine have no coincident or degenerate triangle surfaces; triangle samples clear their measured tyre envelopes. Both Mori-derived cars have a corrected inner arch lip around the actual tyres.
- Ferrari source data contained explicit coincident front/back copies. We removed 40,289 redundant body triangles and 4,476 glass triangles before simplification, selected the outward side for decals, and preserved the original exterior normals. This fixes the crumpled/specular and depth artifacts, rather than hiding them with rough paint.
- Professional glass includes real folded edges and inner/outer surfaces. Normals are checked against the geometry they shade; a common normal is not forced across a physical glass edge. The original full windscreens are preserved. See `docs/fleet50-glazing-audit.json`.
- Mobile silhouettes are measured against the full geometry at side and top views. After allocating more detail to the open cockpit, Berlinetta side error is 0.886% and Targa 0.828% (previously 3.94%/6.30%). All nine are within 3.24%. See `docs/fleet50-lod-checks.json`.
- Berlinetta and Targa intentionally share a professional body platform. Their real closed/open roofs are verified by nine structural rays; their identity is not simulated with a color change or extra decorative appendages.
- Paint, real seats, glazing, tyre/disc pivots and static brake-caliper contracts are preserved. CarConcept seat materials are separated from its cockpit/frame materials so color editing affects the actual seats.

The 216 fallback views are Cycles renders of the shipped full GLBs, using the same projected racing decals. They use 32 samples, 1.5× supersampling, OpenImageDenoise and premultiplied-alpha resizing. They are rendered models, not photographs or claims of a measured 120fps display. Runtime performance is validated separately by the release QA.


## Final delivered budgets and remaining limits

The full fleet is 19,090,260 bytes of raw GLB. The nine mobile models total 225,203 triangles, 4,127,395 bytes of gzip downloads and 6,812,536 bytes of unique decoded geometry buffers. This is measured asset memory, excluding renderer programs, color/depth targets, environments and installed upgrades. The 216 fallback views total 2,140,382 bytes; the nine-car catalogue is 262,856 bytes. All three loading illustrations together are 140,000 bytes.

Every fallback tile covers the same physical width of 0.48m, matching `RACE_SPRITE_METRES`. The long-tail prototype is fully included at all 24 angles. The smallest measured opaque silhouette margin is 9 pixels, above the 2-pixel gate; no view is clipped. These sprites use the full source geometry, while mobile WebGL uses the separately measured LODs.

A final component-level check found a genuine collapse-decimation defect: isolated interior/carbon vertices extrapolated roughly 21mm past the intended model. The generator now projects vertices exceeding their original component envelope by more than 0.5mm onto the original surface. A read-only audit covers every position vertex in all 439 mobile components against the editable sources; the maximum remaining outward deviation is 0.497mm. Complete-car full/LOD bounds differ by at most 0.321mm. See `docs/fleet50-mobile-envelope-audit.json`. The two-triangle cockpit mirrors and tiny carbon material islands are retained from the full model, including their original corner normals; there is no exception that hides their absence in the tests.

The nine models are intentionally not nine unrelated licensed marques. Three variants share CarConcept surfaces, two share the Ferrari platform, and two share Mori's sports-car surfaces. Their cabin/body variants remain structural, and the two prototype shells are original. Sponsor marks and projected racing graphics do not imply a manufacturer endorsement. The result is a game asset adaptation rather than a scanned physical slot car.

## Rebuild order

**Since 63** steps 3-5 and 7 are replaced for cars 0, 1, 3, 4, 5, 6 and 8: `bash scripts/art/cars63.sh <folder with the integral fleet-N.glb>` writes full, phone, packed and livery files in under a minute, then `python3 scripts/art/bake-wear55.py` (inside Blender) bakes the wear. The integral bodies, the three originals and the retired `.blend` masters live outside the site, in `Modelli auto originali/`. The numbers above describe release 50.

Run the following stages from the repository root with Blender 5.2.1 and Python/Pillow available. The temporary paths are reproducible staging locations, not missing dependencies; the downloadable inputs are hash-pinned by the fetch script, and the original rolling hardware for the two prototypes is included in `assets/fleet50/legacy-rolling49`.

1. `python3 scripts/art/fetch-fleet50.py`
2. Run Blender background scripts `fleet50_concept.py`, `fleet50_professional.py`, `fleet50_mori.py`, then `fleet50_variants.py`.
3. Run `fleet50_prototypes.py -- /tmp/slot08-fleet50-prototypes`, then `fleet50_export.py` to prepare all nine models under `/tmp/slot08-fleet50-final`.
4. Run `scripts/art/quantize-fleet50.py` on all full and mobile GLBs. It removes collapsed triangles after rounding and preserves independent shared-index streams. Then run `scripts/art/preserve-fleet50-details.py /tmp/slot08-fleet50-final` and `node scripts/art/fleet50-metadata.mjs /tmp/slot08-fleet50-final`.
5. Run `node scripts/art/export-livery48.mjs /tmp/slot08-fleet50-final`, then `fleet50_masters.py -- /tmp/slot08-fleet50-final`. The `-source.blend` files preserve editable pre-LOD geometry; the `-master.blend` files reproduce the shipped model with packed racing graphics and a studio camera. Neither needs the original temporary directory to open.
6. Render `fleet50_preview.py` and `fleet50_turntable.py` with `SLOT_FLEET_SOURCE=/tmp/slot08-fleet50-final`; pack the latter with `--pack`. Run `scripts/art/package-fleet50.py STAGING PREVIEWS --publish` only after geometry and image gates pass.
7. `fleet50_mobile.py` can rebuild only phone derivatives from the delivered `-source.blend` files, followed by the quantization, small-detail preservation and metadata steps above. It leaves accepted full models and full-model bakes unchanged.

`blender/loading50_scenes.py` creates the actual-model loading scenes and the GT0 studio beauty. The final beauty is `assets/studio50/GT0-beauty.png` with its packed `.blend`; the menu film is composed separately in After Effects by the release pipeline. No new generated substitute car is used in the beauty or film.
