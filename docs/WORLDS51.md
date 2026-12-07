# Populated worlds51

Release51 adds eight sets of original, editable Blender scenery to the actual racing renderer. The selected world loads its own GLB before preparation completes. The models replace the old decorative45 props; the physical49 bridges, tunnels, decks and other traversable landmarks remain. Cars50 keep their source geometry; release51 separately refines lacquer, tyres and track contact.

## Visible content

| World | Authored families | Actual placed objects on its four-lane course |
|---|---|---:|
| Bedroom | Bed with shaped bedding/pillow, desk, bookcase/books, chair, lamp, teddy, train, shoes/laces, football, construction blocks, book stack, basket | 24 |
| Garden | Pergola, bench, wheelbarrow, planted pots, herbs, hose reel, watering can, stone border | 21 |
| Seaside | Beach hut, parasol, deckchair, surfboards, rowboat, lifebuoy, beach crate | 17 |
| Orbital | Lander, rover, solar array, dish, cargo, astronaut, experiment station | 16 |
| Underwater | Observation console, transparent aquarium, coral cluster, kelp, amphora, submersible, fish school | 20 |
| Arcade | Racing cabinet, upright cabinet, pinball, air hockey, prize machine, stool, snack table | 21 |
| Paddock | Garage bay, tool chest, tyre rack, floor jack, compressor, pit table, cone stack | 19 |
| Galleon | Cargo crane, cannon, barrels, cargo chest, anchor/rope, dock piles, fishing net | 19 |

Large foreground anchors are placed before repeated decoration. Their first sampling anchor is at 3.5% of the circuit; the placement search uses the actual exported bounds and can move a prop to keep its complete footprint clear. Every authored family is present in all eight tested default courses. The footprint checks exclude the racing surface, both physical pit paths on four-lane circuits, and neighboring props. The original ground-height function remains authoritative. Bounds are measured from actual transformed vertices once during preparation: an approximate transformed AABB incorrectly placed angled deckchair legs 0.478 m below their real minimum, raising the model by approximately 0.73 m. The regression checks actual vertex minima across all eight sets. Seaside placement also keeps complete footprints on the visible sinusoidal shoreline and away from the first coarse mesh row that slopes to the submerged floor; real foot vertices are raycast onto the rendered ground in the default beach and career course 30. Wet marine scenery stays beyond the dry observatory boundary; consoles and display aquariums stay inside it.

The bedroom additionally has a real runtime enclosure sized to contain the track and every placed object: plaster walls, an inward-facing ceiling, oak skirting, a framed frosted window and sill. It adds four draws and 194 triangles, reusing the existing plaster/oak maps. Height is at least 5.8m, at least 4.6m above the highest sampled road, and 1.3m above the tallest prop. Walls and an opaque window block the old enlarged panoramic backdrop. The ceiling is an interior surface, so it remains visible from below without covering the opening camera from above; top/iso views explicitly hide it. This is a room interior, not an externally modeled building.

## Geometry and materials

`blender/worlds51_assets.py` supplies the common modeling/export pipeline, bedroom and garden. `blender/worlds51_sets.py` supplies the other six sets. Models use shaped cloth/pillows, beveled edges, revolved vessels, curved frames, shoelaces, plant leaves and recognizable equipment details. Finish groups preserve metric UVs, per-vertex pigment and normals, then combine meshes by material during world preparation. There are no additional dynamic lights or per-frame geometry allocations for these props.

Base-color maps for linen, oak and plaster come from the parent task's Higgsfield atlas in `assets/materials51/manifest.json`; its original 4K image and hashes are preserved there. These are **AI-generated base-color textures, not photographs or measured PBR scans**. Surface normals are original procedural maps. Roughness, metalness and clearcoat are authored physical-material parameters. The blue-cotton derivative remains available but is not used by these world packs. No third-party meshes or external fonts are used for these sets.

The Blender glTF export explicitly selects the pigment layer as `COLOR_0`. This is necessary because automatic export otherwise supplied a white channel for mapped materials and placed the intended blanket/book/toy colors in a second channel. Regression tests inspect the exported colors and decoded image pixels, not just filenames.

Each master `.blend` packs its images. Prefab roots use `W51_<name>`; each root has a semantic category and retains separately editable geometry in the master. Exported prefabs are at their own origin; the master displays them as a contact layout. Reimport checks verify roots, geometry, material channels and non-black texture pixels before the export manifest is written.

## Measured mobile cost

The following are **additional world51 scenery costs** for actual Three.js assembly of each default four-lane course, including its soft contact-shadow draw and the bedroom enclosure. They exclude the existing ground, tunnels, tracks, cars, environment maps, render buffers and any shadow passes. Triangle counts are submitted static geometry counts, not a measured frame-time claim.

| World | Triangles | Draws | Owned geometry bytes | Mobile download, gzip bytes | Decoded textures with mipmaps, bytes |
|---|---:|---:|---:|---:|---:|
| Bedroom | 75,210 | 12 | 3,087,632 | 915,595 | 2,097,150 |
| Garden | 66,618 | 8 | 2,847,660 | 660,970 | 2,097,150 |
| Seaside | 40,974 | 8 | 1,694,188 | 621,153 | 2,097,150 |
| Orbital | 73,536 | 6 | 2,925,468 | 499,665 | 699,050 |
| Underwater | 48,842 | 8 | 1,990,584 | 352,721 | 699,050 |
| Arcade | 46,538 | 8 | 1,952,020 | 461,484 | 1,398,100 |
| Paddock | 36,794 | 6 | 1,607,732 | 404,904 | 1,398,100 |
| Galleon | 67,598 | 5 | 2,885,836 | 527,329 | 1,398,100 |

Add 4KiB for the shared 32×32 soft contact-shadow map in the selected world. Only that world's pack is loaded; the eight sets are not simultaneously resident. Desktop maps are 512px, mobile maps 256px. The mobile derivation preserves all geometry buffer bytes exactly and changes embedded images only. Maximum mapped texture residency is approximately 8MiB desktop or 2MiB mobile per world, before the contact map. Anisotropy is capped at 2 mobile and 4 desktop. Mobile props do not cast new shadow-map shadows; their batched contact shadows provide ground attachment. Aquarium transparency uses one ordinary alpha draw, no refraction render target.

Exact hashes, all placement transforms and budget records are in `worlds51-checks.json`; each `assets/worlds51/<world>-manifest.json` identifies the exported Blender version, source/full/mobile hashes, texture dimensions, per-prefab bounds and triangle counts. Manifests do not claim a benchmark result.

## Runtime, retry and resource ownership

`src/render/world-detail51.js` exports `createWorldDetail51(track,{compact})`, `assembleWorldDetail51`, `loadWorldDetail51` and the placement planner. The returned object owns `root`, `placements`, counters, `update()` and idempotent `destroy()`.

Production integration is in `createPlaygroundWorld`: detail and ground-image preparation run together, followed by terrain/physical-structure assembly and attachment. The four progress units represent real completed phases. If either initial load fails, the successful peer is disposed. The caller receives a failure instead of a completed blank world.

URLs are `assets/worlds51/<world>[-mobile].glb.gz?v=51.0.0`, with the corresponding raw `.glb` fallback for an unavailable compressed response or older browsers without `DecompressionStream`. Failed promises are not cached, so a retry performs a real new request. The standalone build embeds the compressed variants once and reuses their exact bytes for retry, avoiding a second raw copy. Like the other compressed game kits, that edition requires native DecompressionStream. The web edition retains its raw HTTP fallback.

Batch assembly clones source geometry before transforming it; source buffers are never mutated. After assembly, original geometries and unused material/image resources are released. World destruction removes the detail root before the parent world cleanup, releases each owned geometry/material/texture/image once, and can safely be called twice. No global scene cache retains prior worlds.

## Rebuild and evidence

Run from the repository root with Blender 5.2.1 or a compatible glTF exporter:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --threads 2 --python blender/worlds51_assets.py -- playroom
```

Repeat with `garden`, `seaside`, `orbital`, `underwater`, `arcade`, `paddock`, and `galleon`. Then derive all mobile images without changing geometry:

```sh
python3 blender/worlds51_mobile.py
node --test tests/worlds51.test.js
```

The Python derivation requires Pillow. Sources resolve paths relative to the repository; no `/tmp` files or original author machine are needed. All generated source assets are retained.

Preview commands, scheduled separately from game GPU measurements:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --threads 2 --python blender/worlds51_preview.py -- playroom
SLOT_WORLD_HERO=1 /Applications/Blender.app/Contents/MacOS/Blender --background --threads 2 --python blender/worlds51_preview.py -- playroom
```

`assets/worlds51/playroom-preview.png` is the visually approved exported-material check. `playroom-hero.png` is a 1920×1080 Blender composition with the real new props, actual fleet50 GT and a simple four-slot oval, accompanied by a packed editable `.blend`. The parent task uses it as the source for AE51. It is an illustration, not a gameplay screenshot.

The seven automated tests pass. They cover all eight packs' exact mobile geometry, gzip/hash/image pixels, valid pigment channel, real placement/road/pit clearance, complete family coverage, draw/geometry budgets, shared resource ownership, retry after 503, a closed bedroom perimeter, and actual prop support points. The enclosure test also raycasts 512 track points across four screen ratios in top/iso views to verify that walls/ceiling do not hide the circuit. Actual browser QA and overall race performance are recorded separately by the release integration task; no physical Safari-device test was performed by this asset task.

These are modeled, textured scenes with a deliberate mobile budget. The set adds legible furniture/equipment and dimensional foreground depth; it does not claim that every scene is indistinguishable from a photograph. Fish, cloth and foliage are static in this detail layer. Existing traversable architecture and environmental effects remain owned by their original modules.
