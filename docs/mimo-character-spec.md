# Mimo — approved character build specification

## Approved visual identity

- Friendly compact robot mascot with a glossy black face and luminous cyan-blue eyes.
- Ornate gold crown with purple gemstones.
- Purple hood and long purple robe with gold trim and embroidery.
- Reflective silver shoulder armor, chest plate, gloves and boots.
- Chest shield carries the JOKER AI identity.
- Preserve the recognizable silhouette, palette, proportions and friendly expression across every animation.

## Actual implementation status

- The live chat currently uses a single flattened WebP character image.
- `mimo-3d.html` is a static image viewer, not a 3D viewer.
- `mimo-rig.js` creates five clipped copies of the same source image and then disables animation, transition and transform through a static-only policy. It is not an articulated limb rig.
- `mimo-chat-state.js` maps request start/reply/error/cancel/reset events to state labels, but those labels do not prove corresponding body animation.
- No `mimo.glb` or independently verified body-part layers are bundled in this branch.

## Required motion upgrade — not delivered

- Export a mobile-optimized GLB or provide genuine separated 2D source layers.
- Separate head, torso, upper/lower arms, hands, upper/lower legs, feet and robe panels.
- Keep crown, face/eye emissive surfaces, chest emblem, armor and robe as distinct materials/meshes where practical.
- Use clean pivots/deformation and secondary robe motion.
- Include real clips for idle, thinking, speaking, greeting, happy, surprise, apology and touch, with smooth transitions.
- Do not substitute whole-image CSS bounce/tilt/glow or crude polygon crops of the flattened source.

## Integration safeguards and acceptance

- Work only on `feature/joker-full-upgrade`; never write to main or Production.
- Preserve existing `mimo-3d.html` interaction/state IDs and the current static fallback until the new rig is tested.
- Validate all 12 states in the actual chat bridge and viewer.
- Capture visual evidence and test on a physical low-end Android device.
- Do not count static-state checks as motion proof or describe the character as 3D before the GLB is loaded and tested.
