# Mimo — approved character build specification

Status: approved visual direction; 3D model and in-app replacement are not yet complete.

## Approved visual identity
- Friendly compact robot mascot with a glossy black face and luminous cyan-blue eyes.
- Ornate gold crown with purple gemstones.
- Purple hood and long purple robe with gold trim and embroidery.
- Reflective silver shoulder armor, chest plate, gloves, and boots.
- Chest shield carries the JOKER AI identity.
- Preserve the recognizable silhouette, palette, proportions, and friendly expression across every animation.

## Reference
A four-view concept sheet (front, side, back, three-quarter) was generated for the 3D modeling stage. It is a modeling reference, not a finished rigged asset.

## Required 3D deliverable
- Export a GLB suitable for a mobile web viewer.
- Separate or rig head, torso, upper/lower arms, hands, upper/lower legs, feet, and robe panels.
- Keep crown, face/eye emissive surfaces, chest emblem, armor, and robe as distinct materials/meshes where practical.
- Use a humanoid skeleton with clean deformation; add secondary robe motion without excessive simulation cost.
- Target mobile-friendly geometry and compressed textures; provide a lower-detail fallback if needed.

## Animation states
Idle breathing; blink and eye look; thinking; speaking gestures; greeting wave; happy celebration; surprise; apology/bow; touch response; seated pose. Transitions should blend smoothly and return to idle.

## Integration safeguards
- Work only on `feature/joker-full-upgrade`; never write to main or Production.
- Preserve the existing `mimo-3d.html` interaction/state IDs and current fallback until the new asset is tested.
- Do not claim 3D generation, rigging, video creation, or integration until the exported GLB is loaded and tested on a mobile viewport.
