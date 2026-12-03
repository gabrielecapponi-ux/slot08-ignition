# Workshop 40 — original Blender replacement assemblies

`workshop40.blend` is the editable metre-scale master. `parts.glb.gz` is its
runtime glTF export. No downloaded meshes, paid assets, procedural textures or
generated product pictures are used. The existing nine car bodies are preserved.

`blender/workshop40.py` constructs 60 exterior fittings (10 each: wing, wheels,
hood/intake, aero kit, lights, exhaust) and 186 mechanical assemblies (levels
0–30 for motor, grip/magnets, brake, brushes, gearing and underbody diffuser).
Each level changes geometry. Engine families use short/long cans, sidewinder,
open-frame, anglewinder and brushless forms; intermediate stages change vents,
terminals, windings or cooling fins. Wheel profiles include rounded tyre
shoulders, open forged spokes, inner barrels, drilled discs and valve stems.
Wings have airfoil cross-sections; exhaust outlets have actual hollow bores.

The generator verifies finite positions, physical envelopes, unique geometry
within every category, export size and all 246 roots after a real Blender GLB
reimport. `manifest.json` records per-model geometry hashes, triangles, bounding
boxes, Blender version and export hash. Root names and metre-scale attachment
coordinates are preserved. No texture allocation is required by this kit.

Runtime loading now uses these same templates for desktop, mobile, garage and
the race. The compact scene's older fitting roots are no longer selected.
`prepareWorkshop()` reuses the already prepared kit. Meshes and materials remain
owned by `AssetKit`; previews, wheel rotors and car clones borrow them.

The six exact mechanical levels remain installed in the car scene graph. The
garage's transparent-shell inspection exposes the engine and other internals.
During a race, enclosed components remain hidden: only copper braids, brake
calipers and diffuser surfaces render (four material batches in total).
Exterior choices are independent of mechanical levels and remain selected in
the per-car save. Automatic body fittings advance every three levels through
all 30 levels; the internal mechanism changes at every level.

The two legacy upgraded turntables depict retired shapes and are no longer
selected. The nine stock photographic turntables remain valid. Canvas fallback
rasterizes an edited car from its current fitted geometry during preparation.

`blender/workshop40_preview.py` renders the reimported models in Cycles on CPU.
`scripts/art/package-workshop40.py` converts that contact sheet into
`catalogue.webp` with the existing 11×7 UI tile layout. `catalogue.json` records
render settings and the exact model/image hashes. Its mechanical thumbnails
are references; the live macro inspector uses the exact selected level.

Validation: `tests/workshop40.test.js` checks real loaded geometry, buffer
sharing, all 60 parts on all nine chassis, fixed wheel hubs during rotation,
distinct rasterized images for every mechanical level, save/reload into the
next race, automatic progression and the visible race hardware draw budget.
