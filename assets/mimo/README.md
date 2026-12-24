# Mimo character assets

This folder is the permanent drop location for the approved Mimo character assets.

## 3D (preferred)

Put the final textured model here:

- `assets/mimo/mimo.glb`

Requirements:
- GLB 2.0, textured and optimized for web/mobile.
- Character must match approved design option 1.
- Include eight separate animation clips, ideally named exactly:
  `Idle`, `Think`, `Talk`, `Hello`, `Happy`, `Surprise`, `Sorry`, `Touch`.
- Use a humanoid rig/skeleton for body motion and facial blendshapes or equivalent facial controls where available.
- Keep textures embedded in the GLB. Prefer mobile-friendly texture sizes and mesh complexity.

If the clips use different names, edit `mimo-animations.json` so each state maps to the exact clip name in the GLB.

## 2D fallback (same approved reference image)

Place seven transparent PNG layers in `assets/mimo/2d/`:

- `cape.png`
- `body.png`
- `arm-left.png`
- `arm-right.png`
- `head.png`
- `crown.png`
- `eyes.png`

All layers must use the same canvas dimensions and registration point so they align without offsets. Export each layer with transparency from the approved original image; do not redraw or substitute the character. The viewer already includes CSS motion for breathing, cape sway, crown shimmer, blinking, greeting, happy bounce, thinking, apology, surprise and touch response.

## Current state

The loader and state mapping are in place. The actual GLB and separated transparent PNG layers are not bundled yet; do not mistake the loader scaffolding for a finished character asset. The approved reference artwork is required to make the 2D layers faithful.
