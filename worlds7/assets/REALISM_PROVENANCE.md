# Original realism detail pack

Created 29 November 2026 for SLOT08 using local Blender 5.2.1 LTS. The geometry and materials are original procedural work in `blender/build_realism.py`; no stock meshes, downloaded textures or paid generation services are used.

## Editable source and runtime files

- `blender/realism.blend`: editable overview scene with the GT displayed at 7× scale and natural props arranged separately for review. This presentation scale is **not** used by the game.
- `blender/realism.blend.xz`: lossless compressed copy of the same master.
- `assets/realism.glb`: runtime geometry, all six root origins at zero, metre units, Y up. `realism.glb.gz` is an optional lossless compressed copy.
- `assets/realism-preview.png` and `assets/realism-car-preview.png`: CPU Cycles renders of the actual exported design, 20 samples with denoising.
- `assets/realism-metrics.json`: export sizes, mesh/triangle counts, source-space bounds and round-trip verification result.

Run from the project root with a Blender executable available:

```sh
blender --background --factory-startup --python blender/build_realism.py
```

The build saves only these dedicated files. It does not overwrite the earlier `slot08.blend` or `worldkit.blend` masters.

## Integration contract

`CAR_GT` uses the game's original +X forward direction, .18 m wheelbase and approximately .33 m overall length. The lower greenhouse ends around .104 m above the origin; roof decals are projected onto that curved surface with a .6 mm clearance. Older roof LED upgrades are fitted to the lower roof using owned geometry copies; the workshop kit stays unchanged. `MAT_lime_enamel` is the recolourable clear-coated paint. Stock component names retain the existing `GT_*` customization filters.

Four independent wheel roots preserve axle pivots: `GT_wheel_front_left`, `GT_wheel_front_right`, `GT_wheel_rear_left` and `GT_wheel_rear_right`. Rotate them around local Z in glTF/Three.js. Brake calipers remain attached to the chassis. Their geometry must be excluded from the body batch if wheels are animated separately.

`PROP_pine`, `PROP_oak`, `PROP_palm`, `PROP_boulder` and `PROP_cabin` replace the corresponding kit entries. Trees use individual vertex-coloured leaves and tapering branches; each tree has two meshes/material draws. The cabin has lap siding, window recesses and glazing, a pitched slate roof and a chimney. Vegetation, stone and timber are still real-time geometry without photographic textures: the pack adds natural silhouettes and detail rather than promising photographic realism.

## Validation performed

The build exported a GLB and immediately reimported it into Blender, asserting that all six expected roots survived. Source metrics are recorded automatically. Closed body loft normals are recalculated outward before export; the runtime paint also preserves the GLB face visibility setting. The overview and a separate close car view were rendered and visually inspected. Runtime lighting, customization and performance depend on the game renderer and are checked separately in the browser.

`tests/realism-assets.test.js` loads the actual GLBs and executes runtime batching: wheel pivots and rolling radius, all 60 individual upgrades, all paint colours, roof decal surface clearance, roof LED fit and resource ownership during car replacement.
