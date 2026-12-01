# SLOT08 impact animation

Original composition authored in the local Adobe After Effects app through the dedicated MCP shape and keyframe operations. Master: SLOT08-Impact.aep. The initial composition was empty; no existing user project was replaced.

256×256 px, 24 fps, sixteen animated sparks with varying travel/lifetime. impact-operations.json contains the exact batch operations used to author the composition. impact-alpha_0.png through impact-alpha_15.png are the raw RGBA frames at t=i/24. The game plays them from assets/fx/impact-atlas.png in a bounded pool of eight sprites on derailment/ground impact.

Re-export using ae_render_frame with colorManaged="off" to preserve alpha; the bridge's managed conversion flattened this particular output to RGB. Run python3 scripts/pack-impact.py from the repository to validate alpha and repack (Pillow required only for authoring). The game has no image-processing dependency.

Visual checks: sampled AE frames and actual browser crash; no opaque background rectangles. Reduced motion disables decorative spark bursts.
