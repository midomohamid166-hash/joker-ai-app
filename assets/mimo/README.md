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

The viewer is configured to load seven full-canvas **4K WebP** layers from `assets/mimo/2d/`, but the 4K files have not yet been generated or committed:

- `background.webp`
- `cape-left.webp`
- `cape-right.webp`
- `body.webp`
- `arm-left.webp`
- `arm-right.webp`
- `head.webp`

The intended output size is 2731×4096 with a shared registration point. The six character-part layers will use the alpha masks from the supplied rig package applied to the supplied 4K source image; transparent WebP will be lossless. The background will be upscaled separately. The crown and face are part of the head layer; eye blinking is a separate CSS eyelid overlay. Keep both cape halves and both arms as separate layers so their motion remains independent.

## Current state

The GLB model is not bundled. The user supplied a 2D rig archive containing seven 1024×1536 PNG masks, a 2731×4096 reference image, and a motion-preview GIF. The viewer now maps to seven corresponding 4K WebP names, but the WebP layers still need to be generated and committed under this folder before the live app can display the rig. The GIF is only a visual reference, not a replacement for independently animated layers.
