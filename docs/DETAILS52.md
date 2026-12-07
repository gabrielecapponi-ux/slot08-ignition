# Scenery and car finishes52

Release52 adds 24 new original Blender prop families to the eight actual racing environments. Existing51 props, the bedroom enclosure, physical structures, ground-height rules and the complete fleet50 geometry remain intact. This is modeled scenery with authored materials, not a claim of scanned or photographic assets.

## New objects

| World | New families | Total placed objects, default four-lane course |
|---|---|---:|
| Bedroom | Tricycle with frame, pedals and spoke wheels; fabric backpack with straps/zipper; drawing board with pencils and brushes | 30 |
| Garden | Lawnmower with collector/handle; pedestal birdbath with bird; potting bench with pots/tools | 27 |
| Seaside | Lifeguard tower with ladder/chair/canvas; cooler with bottles; ribbed scallop shells | 24 |
| Orbital | Jointed service arm with claw/cable; pressure capsule with hatch/panels; specimen case | 23 |
| Underwater | Sea turtle with flippers and segmented shell; hollow sponge colony; research console with pressure cylinders | 27 |
| Arcade | Basketball game with hoop/net; dance platform with railing; token counter | 27 |
| Paddock | Diagnostic cart with monitor/keyboard/cable; engine on wheeled trolley; paired axle stands | 26 |
| Galleon | Capstan with spokes/coiled rope; woven fish baskets; open rowing dinghy with benches/oars | 25 |

Each family is a distinct mesh, not a renamed copy. Original51 families keep the same triangle counts and metric envelopes. The new families use the existing material grouping and texture sets, including the parent task's Higgsfield base-color maps51. These remain AI-generated base colors and original procedural normal maps, not measured PBR scans. No new external image or mesh source was downloaded.

Props are placed from measured transformed vertices, respecting the circuit, both pit paths, other prop footprints, the dry underwater observation area and the visible shoreline. The previous regression for angled deckchair legs is retained. The new turtle/sponges stay beyond the dry observatory boundary. Objects are static; no new obstacle collision or animation is implied.

## Measured scene cost

Actual compact Three.js assembly of each default four-lane course:

| World | Additional scenery triangles | Draws | Owned geometry bytes | Selected mobile gzip bytes | Decoded maps with mipmaps, bytes |
|---|---:|---:|---:|---:|---:|
| Bedroom | 84,886 | 12 | 3,554,640 | 970,955 | 2,097,150 |
| Garden | 80,098 | 9 | 3,471,172 | 734,121 | 2,097,150 |
| Seaside | 52,208 | 8 | 2,162,316 | 709,295 | 2,097,150 |
| Orbital | 82,494 | 8 | 3,315,260 | 686,105 | 1,398,100 |
| Underwater | 60,248 | 8 | 2,461,464 | 422,838 | 699,050 |
| Arcade | 56,974 | 8 | 2,412,468 | 514,998 | 1,398,100 |
| Paddock | 53,432 | 7 | 2,486,324 | 485,494 | 1,398,100 |
| Galleon | 86,646 | 5 | 3,673,076 | 600,224 | 1,398,100 |

These counts include the contact-shadow draw and bedroom shell, and exclude roads, cars, physical tunnels/landmarks, existing ground/water, HDRs, render buffers and shadow passes. Add 4KiB for the selected world's contact-shadow map. Only one world pack is loaded; the eight texture sets are not simultaneously resident. No per-frame geometry allocation or new light/refraction target is added.

Maps stay 512px desktop/256px mobile; mobile geometry bytes are identical. Higher resolution was not needed for this change: the added geometry and material separation improve object recognition while preserving the previous texture residency. Every compressed mobile pack is below 1MB. `worlds52-checks.json` records actual transforms, hashes and counts; per-world manifests record source/export information.

## Car material refinement

`src/render/car-detail52.js` exports `finishCarDetail52(root)` and `lacquerNormal52()` for integration by the renderer owner.

The first function refines the existing named forged-alloy rims, steel brake rotors and optical/tail lenses. Aluminium uses a satin metallic response; rotor steel has a broader highlight. Subtle metre-based roughness grain fades with screen derivatives before becoming subpixel, reducing the risk of a sparkling wheel surface. Lens metalness is zero, consistent with a dielectric lens, while color and existing emissive values are preserved. No geometry, wheel origin, paint color, car silhouette or lamp animation is changed. Each shared source finish is cloned once per car and marked for disposal; already private finishes are reused to avoid leaking a superseded material. There is no new draw call or image texture for this step.

`lacquerNormal52()` creates one deterministic 128×128 normal map with a smoothed stochastic height field, replacing the older strongly periodic 64×64 pattern. It uses mip filtering and remains a shared renderer-owned texture. Raw pixel allocation is 64KiB (approximately 85.3KiB with mipmaps), up from 16KiB. The existing clearcoat normal scale can stay at 0.028. The map is subtle surface relief, not a new color or emission layer. Car geometry/master files and nine fleet identifiers remain untouched.

Hook order: call `finishCarDetail52(root)` after hardware fitting and before `installCarMotion`; import `lacquerNormal52 as lacquerTexture` for the renderer's shared lacquer allocation. The release integration owner handles Scene3D and final visual shader validation.

## Sources, reproducibility and checks

`blender/worlds52_assets.py` builds original new objects with the preserved51 helper library, then exports each full world and reimports it in Blender. `worlds52_mobile.py` changes embedded image sizes only. `worlds52_verify.py` opens all eight masters and checks that every image is packed and every expected prefab exists. Manifests and `worlds52-masters.json` record verification and hashes. Masters, original51 source code and materials51 remain in the repository; no temporary-machine paths are required.

From the repository root, with Blender 5.2.1 or a compatible glTF exporter on PATH:

```sh
blender --background --threads 2 --python blender/worlds52_assets.py -- playroom
```

Repeat for `garden`, `seaside`, `orbital`, `underwater`, `arcade`, `paddock`, and `galleon`, then:

```sh
python3 blender/worlds52_mobile.py
blender --background --threads 2 --python blender/worlds52_verify.py
node --test tests/worlds51.test.js tests/worlds52.test.js tests/car-detail52.test.js tests/car-shader52.test.js
```

Pillow is required for the mobile derivation. `worlds52_preview.py` renders the exported new prefabs as a studio inspection; rendering is kept separate from game-performance measurement. `assets/worlds52/playroom-detail-preview.png` shows the actual new bedroom geometry/materials and was visually inspected, including wheel/floor contact. The two `details-sheet-0.png` / `details-sheet-1.png` plates cover all 24 additions; their editable Blender compositions are preserved alongside them. These are asset previews, not gameplay screenshots. The inspection then caught and corrected a top opening in the capsule and buried turtle scute outlines; those two CPU-reexported assets are newer than the inspection plates. No other shapes or placements were changed by that correction.

The 15 focused detail/asset tests cover full/mobile geometry identity and image pixels, all-family placement and actual support heights, shared-resource disposal and retry, bedroom visibility, 24 distinct new meshes without replacing the old ones, material ownership, unchanged car geometry/colors/emission, shader chunk compatibility, bounded lacquer normals and all nine real fleet GLBs passing through the finish hook without geometry or source-material mutation. Browser performance and all-eight-world gameplay captures remain part of the parent release QA. No physical iPhone/Safari-device test is claimed by this asset task.

Runtime URLs are `assets/worlds52/<theme>[-mobile].glb.gz?v=52.0.0` and raw `.glb` fallback. The web edition keeps the raw HTTP fallback. The standalone embeds each compressed pack once and reuses its gzip bytes for retry, requiring native DecompressionStream like the existing compressed kits. Runtime roots retain `W51_` identifiers for compatibility; the source generator and manifest revision identify 52.


## Shared shader composition correction

Final offline WebGL QA found duplicate `carShelter` declarations on forged aluminium shared by a static trim batch and rolling wheels. The rolling wrapper had looked up the original material's hook at compile time, after the static material acquired a shelter wrapper; the wheel then received shelter twice. Motion now captures the upstream compile callback and program key before later material changes, preserving the distinct grain/rolling programs. Superseded private materials are disposed only if no live mesh still references them. Shelter installation is idempotent and keeps one uniform per car; a material borrowed from another car is cloned and rebound without stacking wrappers.

`tests/car-shader52.test.js` reproduced both the duplicate declaration and premature disposal before the correction. Its final checks run the actual batching/detail/rolling/shelter composition on all nine GLBs, two cars each, plus shared-material rebinding and repeat installation. Together with motion, material and tunnel regressions, 18 targeted tests pass. Browser compilation and offline QA remain the final integration gate.
