# Joker AI — Handoff Summary

Branch: `feature/joker-full-upgrade`
Latest verified code commit: `db96db80ac2768dbc018bbd4474c96f1695e53fa`
Repository: https://github.com/midomohamid166-hash/joker-ai-app

## Project contents
- `index.html`: main Joker chat, settings, local history, app/game creator entry points, and Mimo chip.
- `api/chat.js`, `api/health.js`: same-origin frontend API handlers.
- `mimo-chat-state.js`, `mimo-3d.html`, `assets/mimo/`: Mimo chat states, GLB/2D viewer, and animation mapping.
- `server/api/`, `server/tests/`: standalone server handlers and automated tests, including tests for the root same-origin API.
- `store.html`, `supabase/`: storefront, Supabase bridge, SQL schema, and security/checkout migrations.
- `game-studio.html`: standalone Canvas driving-game prototype.
- `video-studio.html`: browser-based video preview, trim, title, and WebM export.
- `.github/workflows/server-tests.yml`: CI workflow.
- `PROJECT-STATUS.md`: current module status and release gates.

## Implemented at code level
- Chat uses same-origin `/api/chat` and health checks use `/api/health`; root API keeps credentials server-side, rotates through up to nine Groq keys, falls back through up to nine Gemini keys, and resolves persona IDs through a server-owned allowlist.
- Chat conversation switching and response rendering preserve the conversation that initiated each request.
- App/game creator supports generated HTML, isolated iframe preview, retries/smoke checks, local save/reopen, and HTML export.
- Game Studio has a driving-game prototype with three camera layouts, touch/keyboard controls, pause/resume, and local best scores.
- Storefront has cart/checkout validation and SQL-side checks, but no live Supabase migration or transaction test has been completed.
- Video Studio has local preview, trimming/title controls, and WebM export handling; real device/codec/audio acceptance remains outstanding.
- Mimo viewer maps seven separate 2D source layers and an eyelid overlay; 8 state buttons and state descriptions are present.

## Provider key configuration
The current Vercel environment inventory shows only one `GROQ_API_KEY` variable in each environment (Development, Preview, Production). No numbered Groq fallback keys or Gemini keys are configured yet. Values are masked and have not been validated. The API code supports up to nine keys for each provider, but additional fallback paths remain inactive until the corresponding variables are added in Vercel.

## Verified tests
GitHub Actions run #86 on commit `db96db8` passed **36/36 tests**. This covers mocked root API behavior, nine-slot Groq key rotation and Gemini fallback, server API behavior, frontend syntax/static checks, Mimo state/layer mappings, and storefront security checks. It is not a live browser-to-Groq or mobile-device test.

## Mimo asset status — not complete yet
The user supplied `mimo-rig-package.zip`, containing seven full-canvas 1024×1536 RGBA PNG layers/masks (`background`, `cape-left`, `cape-right`, `body`, `arm-left`, `arm-right`, `head`) and a motion-preview GIF. `mimo-assets.zip` contains a 2731×4096 4K reference. The viewer now expects seven aligned 4K WebP files named `background.webp`, `cape-left.webp`, `cape-right.webp`, `body.webp`, `arm-left.webp`, `arm-right.webp`, and `head.webp`. Those WebP files have not yet been generated or committed under `assets/mimo/2d/`, so the live app cannot display the articulated character yet. The crown and face are included in the head layer; blinking is an eyelid overlay. No GLB model is present.

## Remaining release gates
- Generate and commit the seven aligned 4K WebP rig assets, then verify all independent motions and eight states in the actual app.
- Run a real browser-to-API test on a new Preview and confirm a live provider reply (not just unit tests).
- Test creator save/reopen/export and representative generated app/game projects on desktop and mobile.
- Apply and test Supabase migrations against the real project, including RLS, cross-user isolation, stock races, and duplicate-item behavior.
- Test Video Studio export/audio/codec behavior and responsive layout on real devices.
- Add genuinely different Game Studio genres and complete scoring/collision/win-loss/restart acceptance.
- Complete responsive/accessibility/security review and inspect the final diff.

## Deployment guardrails
- Work stays on `feature/joker-full-upgrade`.
- Do not modify `main` or Production without explicit approval.
- Create one consolidated Preview only after the release gates pass.
