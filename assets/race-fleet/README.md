# Race-body photography bake

These 11 atlases preserve all nine existing fleet bodies and the two supported GT-08 upgrade combinations. Each atlas retains the runtime contract: 6 columns × 4 rows, 24 bearings, 320 × 216 pixels per frame, transparent RGBA.

The 2 December 2026 revision uses the actual existing fleet GLBs in Blender Cycles. Geometry, body names, wheelbase, customization routing and the nine-car catalogue are unchanged. The improvement is in the captured lighting and materials, sampling and image reduction:

- 48 samples at 1.5× final resolution, OpenImageDenoise and eight ray bounces.
- The verified, linear `assets/lighting/forest.hdr` lights and reflects in the body and glass. HDR source attribution is recorded with the lighting assets.
- Clear-coated paint at roughness .21, clearcoat roughness .065, metalness .34 and IOR 1.48. Glass, carbon, rubber and machined aluminium retain distinct responses.
- Premultiplied-alpha Lanczos reduction avoids dark edge halos. The old strong median filter is removed so grilles, seams and wheel detail survive.
- The magenta pigment carrier remains compatible with the runtime paint remapping. Neutral clearcoat highlights are retained. The final pixel size and decoded tile memory have not grown.

The editable GT-08 bake scene is `blender/fleet37-photographic-master.blend`. The remaining bodies are rebuilt from their existing GLBs by the same script. Material changes in this scene affect the baked race photographs; live Three.js garage/race material changes are implemented separately by the renderer.

```sh
blender --background -t 7 --python blender/race_turntable.py -- /tmp/slot08-fleet-photo
python3 blender/race_turntable.py --pack /tmp/slot08-fleet-photo
python3 blender/verify_race_turntable.py
```

Metal is selected when available, otherwise Cycles uses CPU. `SLOT_FLEET_DEVICE`, `SLOT_FLEET_HDR`, `SLOT_FLEET_SAMPLES` and `SLOT_FLEET_SUPERSAMPLE` allow explicit offline overrides. No preferences are saved outside the process.

`photographic-manifest.json` records actual render parameters, source hashes and silhouette margins. `photographic-validation.json` verifies the 11 final atlases and 264 nonempty, unclipped frames. Pass a previous `fleet-0.webp` path to the verification script to regenerate the before/after image. `photographic-comparison.webp` compares the previous and current GT-08 bake with the same runtime paint remapping; it is a QA image, not a game asset.
