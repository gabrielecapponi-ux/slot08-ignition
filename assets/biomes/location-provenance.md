# Photographic backgrounds for release 37

The seven `location-*.webp` backgrounds are converted from the original **4K photographic HDR captures** from [Poly Haven](https://polyhaven.com/). The source assets use the [CC0 licence](https://polyhaven.com/license). No generated imagery, invented scenery or artificial upscaling is used.

| Game environment | Photograph |
| --- | --- |
| Forest | [Autumn Meadow](https://polyhaven.com/a/autumn_meadow) |
| Alpine | [Snowy Hillside 02](https://polyhaven.com/a/snowy_hillside_02) |
| Harbor | [Small Harbor 01](https://polyhaven.com/a/small_harbor_01) |
| Coast | [Fish Hoek Beach](https://polyhaven.com/a/fish_hoek_beach) |
| Canyon | [Valley of Desolation](https://polyhaven.com/a/valley_of_desolation) |
| Desert | [Drakensberg Solitary Mountain](https://polyhaven.com/a/drakensberg_solitary_mountain) |
| Night | [Night Bridge](https://polyhaven.com/a/night_bridge) |

`blender/race_environments.py` uses Blender's AgX display conversion. Output is 4096 × 2048 RGB WebP at quality 85. To retain the established composition, the original 2K HDR capture supplies the exact previous exposure calculation and horizontal rotation. Those values are applied to the new 4K pixels. This matters for overcast captures: independently selecting the brightest cloud pixel at another resolution can rotate the entire view.

Raw 4K photographs and the original 2K references remain outside the repository. Download the 4K files as `<capture>.hdr` in a working folder, and the original 2K files under its `reference-2k/` child folder, then run:

```sh
blender --background --python blender/race_environments.py -- /path/to/photographs
```

An optional list of biome names after the folder limits conversion, for example `forest`.

`location-sources.json` records direct official download URLs, SHA-256 hashes for both source resolutions, exposure, rotation, Blender version, dimensions and final file sizes. `location-validation.json` compares the horizon alignment and downsampled colour against the previous committed 2K backgrounds. Conversion increases spatial detail while preserving the previous viewing direction and tone mapping.

A 1.5 MB per-file target is recorded in the manifest. The detailed forest photograph slightly exceeds that target at the requested quality 85; the seven-file total remains below 6 MB. The images are background textures; the separate linear HDR maps in `assets/lighting/` supply the runtime reflections and illumination.

Validation command: `python3 blender/verify_race_environments.py`. All seven backgrounds retain zero measured horizon shift at 512-pixel comparison width; mean absolute RGB differences after equal-size downsampling are below 1.6 levels out of 255.
