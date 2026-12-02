# Mobile delivery assets

Derived locally from the shipped Slot08 masters. No models, photographs, materials,
camera alignment or exposure settings were replaced. The nine car masters and their
existing mobile fleet remain untouched.

| Resource | Desktop | Mobile |
| --- | ---: | ---: |
| Location panorama, RGBA before mipmaps | 4096×2048 / 32MiB | 2048×1024 / 8MiB |
| Linear HDR, RGBA half float before PMREM | 1024×512 / 4MiB | 512×256 / 1MiB |
| Kit resident geometry buffers, including runtime detail | 14.19MiB | 7.58MiB |
| Kit triangles, including runtime detail | 278,533 | 112,011 |
| Initial scenery packages | 6 | 1 |

These are asset/buffer measurements, not a claim about a browser's total process
memory or frame rate. GPU mipmaps, render targets, generated track geometry and cars
are additional. Mobile workshop preparation downloads the precision parts only
when opening the garage; coarse race fittings stay available after that download.

`scene.glb.gz` combines the final authored root names from worldkit, the gantry,
botanical, diorama and scenery15 packs. Blender decimates high-density scenery;
all 60 mechanical fittings, their pivots, and botanical leaf/branch geometry are
preserved. Precision workshop parts are deliberately absent. The gzip is
deterministic and the decoded GLB is 9,357,604 bytes. Raw scene triangles are 111,395;
the runtime adds 616 detail triangles.

`manifest.json` records every input hash, output hash, Blender version and reimport
result. The HDR derivative entries refer back to `../lighting/sources.json` for
the original Poly Haven CC0 provenance. HDR area filtering is performed in linear
radiance, followed by direct RGBE encoding. It applies no display transform,
normalization or new rotation. All eight reimports preserve mean radiance within 1%;
forest and studio retain highlights above 16.

The seven 2K WebP derivatives and their hashes are in
`../biomes/mobile/manifest.json`. They use the unchanged 4K photographs as sources,
Lanczos reduction and quality 85. Moon/space already ship at 2K and are reused.

Rebuild with Blender 5.2+ and Python/Pillow:

```sh
blender --background --factory-startup --python blender/mobile_assets.py
python3 scripts/art/mobile-panoramas.py
node --test tests/mobile-assets.test.js
```

Validation loads the actual packaged GLBs and HDRs through the vendored Three.js
loaders. It checks all prop/part names, attachment bounds, finite vertices, memory
reduction, pixel-level HDR agreement, shared-resource ownership, deferred workshop
requests and progress callbacks. Compact car decoding is serialized with an event
loop yield between completed models; progress reports completed resources only.
