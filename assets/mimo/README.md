# Mimo character assets

## Actual assets currently present

- `mimo-original-transparent.webp`: one flattened transparent character image.
- `mimo-character.webp`: one flattened character image.
- `mimo-3d.html`: a static image viewer; it does not load a GLB or a skeletal rig.
- `mimo-rig.js`: a static-only visual wrapper. Its five clipped regions reuse the same full source image; it is not a true separated-limb rig. A policy disables animation, transitions and transforms.
- `assets/mimo/mimo-animations.json`: a future GLB clip-name specification only. The referenced `mimo.glb` is not present.

There are no verified independent arm, hand, leg, head or robe image layers in this branch, and no GLB file. Do not describe the current viewer as an articulated 2D rig or a completed 3D character.

## Approved identity

Preserve the gold crown, black glass face, cyan-blue eyes, silver armor, purple robe and gold details. Keep the existing single-image static fallback until a proper rig is available.

## Required motion deliverable

Use a genuine source-layered 2D rig or a mobile-optimized GLB with independently deforming head, torso, arms, hands, legs and robe panels. Include real animation clips for idle, think, talk, hello, happy, surprise, sorry and touch. Do not fake motion with whole-image bounce, glow or tilt, and do not cut one flattened image into crude polygons and call it a rig.

## Acceptance gates

- Source layers or GLB must exist and be inspected before enabling motion.
- Verify all 12 UI states and transitions in the actual chat and viewer.
- Capture per-state screenshots/video and verify limb pivots, eye alignment, robe movement and visual fidelity.
- Test on a physical low-end Android device.
- Do not count static-state tests as motion proof.
