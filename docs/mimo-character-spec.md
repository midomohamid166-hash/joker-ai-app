# Mimo — approved character build specification

Status: the approved character identity is represented in the integrated 2D rig. A production 3D model remains a future upgrade.

## Approved visual identity
- Friendly compact robot mascot with a glossy black face and luminous cyan-blue eyes.
- Ornate gold crown with purple gemstones.
- Purple hood and long purple robe with gold trim and embroidery.
- Reflective silver shoulder armor, chest plate, gloves, and boots.
- Chest shield carries the JOKER AI identity.
- Preserve the recognizable silhouette, palette, proportions, and friendly expression across every animation.

## Current integrated implementation
- `mimo-3d.html` contains an 11-layer WebP rig embedded as data URIs; no external `assets/mimo/2d/` files are required for the viewer.
- Arms and legs are drawn as independent segments with shoulder, elbow, hip, knee and ankle pivots.
- The rig adds breathing/body movement, blinking, eye movement, emotion effects and 12 selectable states: idle, think, talk, hello, happy, surprise, sorry, touch, cry, sit, bow and love.
- The live chat page drives the rig state using a same-origin `postMessage` bridge. The separate `mimo-chat-state.js` controller maps request start/reply/error/cancel/reset events to the chat chip and open rig viewer.

## Required 3D upgrade (not yet delivered)
- Export a GLB suitable for a mobile web viewer.
- Separate or rig head, torso, upper/lower arms, hands, upper/lower legs, feet, and robe panels.
- Keep crown, face/eye emissive surfaces, chest emblem, armor, and robe as distinct materials/meshes where practical.
- Use a humanoid skeleton with clean deformation; add secondary robe motion without excessive simulation cost.
- Target mobile-friendly geometry and compressed textures; provide a lower-detail fallback if needed.
- Include animation clips for idle, thinking, speaking, greeting, happy, surprise, apology and touch, with smooth transitions to idle.

## Integration safeguards
- Work only on `feature/joker-full-upgrade`; never write to main or Production.
- Preserve the existing `mimo-3d.html` interaction/state IDs and current 2D fallback until the GLB is tested.
- Validate all states and the chat bridge on a physical low-end Android device.
- Do not claim 3D generation, rigging, or replacement until the exported GLB is loaded and tested on a mobile viewport.
