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

The supplied articulated 2D rig uses seven full-canvas PNGs in `assets/mimo/2d/`:

- `background.png`
- `cape-left.png`
- `cape-right.png`
- `body.png`
- `arm-left.png`
- `arm-right.png`
- `head.png`

All seven images use the same 1024×1536 canvas and registration point. The crown and face are part of the head layer; eye blinking is a separate CSS eyelid overlay, not a missing PNG. Keep both cape halves and both arms as separate layers so their motion remains independent.

## Current state

The GLB model is not bundled. The user supplied a 2D rig archive containing the seven PNG layers and a motion-preview GIF; the viewer now maps to those exact layer names. The PNGs still need to be committed under this folder before the live app can display the rig. The GIF is only a visual reference, not a replacement for independently animated layers.
