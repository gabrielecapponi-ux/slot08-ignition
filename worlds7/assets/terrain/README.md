# Photographed terrain — Poly Haven CC0

Original, unmodified 1024 × 1024 JPEG texture maps downloaded on 2026-11-29.

- [Leafy Grass](https://polyhaven.com/a/leafy_grass), Charlotte Baglioni: diffuse and OpenGL normal; used for forest, alpine and night terrain.
- [Aerial Beach 01](https://polyhaven.com/a/aerial_beach_01), Rob Tuytel: diffuse and OpenGL normal; used for coast, harbor, desert and canyon terrain.

Poly Haven explicitly licenses these assets under [CC0](https://polyhaven.com/license), allowing redistribution and commercial use. No account, payment or runtime network access is needed. `sources.json` records the original download URL, authorship, byte size and SHA-256 for every file. Original download checksums were verified against the Poly Haven API.

Total original JPEG bytes: 3,039,703. The game decodes albedo in sRGB, normal maps in linear space, uses modest normal strength and neutral vertex colour modulation. Only the material transforms/tile scale vary; the image files are unchanged. `scripts/standalone.mjs` embeds all four maps in the standalone HTML. Generated textures remain a fallback if images fail to load.
