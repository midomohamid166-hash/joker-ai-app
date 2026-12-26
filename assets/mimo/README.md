# Mimo character assets

This folder documents the approved Mimo identity and the current rig packaging.

## Current in-app rig

The working 2D rig is embedded directly in `mimo-3d.html` as 11 WebP data-URI layers, so it does **not** depend on files in an external `assets/mimo/2d/` directory:

- `base`
- `lt`, `ls`, `lf` — left leg segments
- `rt`, `rs`, `rf` — right leg segments
- `left-upper`, `left-lower`
- `right-upper`, `right-lower`

The viewer draws independently moving arms and legs, interpolated joints, body motion, eye movement/blinking, tears and expression effects. It exposes 12 states: idle, think, talk, hello, happy, surprise, sorry, touch, cry, sit, bow, and love. The chat page sends state changes to the viewer through a same-origin `postMessage` bridge; the chat animation controller is separately covered by unit tests.

## 3D (future upgrade)

The preferred future deliverable remains a textured, mobile-optimized GLB at:

- `assets/mimo/mimo.glb`

Requirements:
- GLB 2.0 with embedded/mobile-friendly textures.
- Match the approved gold crown, black glass face, cyan-blue eyes, silver armor, purple robe and gold details.
- Use a proper humanoid rig with independent limbs and secondary robe motion.
- Provide animation clips for idle, think, talk, hello, happy, surprise, sorry and touch (or update `mimo-animations.json` to the exact clip names).

No GLB is currently bundled. Do not describe the existing 2D rig as a completed 3D model.

## Quality gates still open

- Test the 2D rig and all 12 states on a physical low-end Android phone.
- Review motion smoothness, limb pivots, eye alignment and visual fidelity against the approved reference.
- Build and test the GLB before switching the live viewer away from the working 2D rig.
