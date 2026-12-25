# Joker AI — Handoff Summary

Branch: `feature/joker-full-upgrade`
Latest verified code commit: `d76c0fad71e844efb17e85b3d2dd0a524825b868`
Repository: https://github.com/midomohamid166-hash/joker-ai-app

## Project contents
- `index.html`: main Joker chat, settings, local history, app/game creator entry points, and Mimo chip.
- `api/chat.js`, `api/health.js`, `api/runway.js`: same-origin frontend API handlers; Runway generation credentials stay server-side.
- `mimo-chat-state.js`, `mimo-3d.html`, `assets/mimo/`: Mimo chat states, GLB/2D viewer, and animation mapping.
- `server/api/`, `server/tests/`: standalone server handlers and automated tests, including tests for the root same-origin API.
- `store.html`, `supabase/`: storefront, Supabase bridge, SQL schema, and security/checkout migrations.
- `game-studio.html`: prompt-driven AI game-production workspace with sandboxed preview and local export.
- `video-studio.html`: browser-based video preview, trim, title, and WebM export.
- `media-studio.html`: local image editing/export, AI-generated SVG artwork, real Runway image generation/reference editing, Runway Seedance 2.5 text/image-to-video with 4K ratios and audio, and AI storyboard generation.
- `cyber-lab.html`: local defensive cybersecurity toolkit and same-origin security-header audit.\n- `vercel.json`: baseline HSTS, nosniff, referrer, frame, permissions, and API no-store headers.
- `.github/workflows/server-tests.yml`: CI workflow.
- `PROJECT-STATUS.md`: current module status and release gates.

## Implemented at code level
- Chat uses same-origin `/api/chat` and health checks use `/api/health`; root API keeps credentials server-side, rotates through up to nine Groq keys, falls back through up to nine Gemini keys, and resolves persona IDs through a server-owned allowlist.
- Chat conversation switching and response rendering preserve the conversation that initiated each request.
- App/game creator supports generated HTML, isolated iframe preview, retries/smoke checks, local save/reopen, and HTML export.
- Game Studio now creates user-directed standalone HTML games through Joker AI, with genre/camera/scale/visual options, sandbox preview, initial runtime probe, local save/open, and export. It no longer forces a small sample driving game.
- Storefront has cart/checkout validation, seller products/orders, catalog search/sorting, and local favorites; no payment gateway is configured and checkout records orders only. No live Supabase migration or transaction test has been completed.
- Media Studio now calls the Runway API for Nano Banana 3 image generation/reference edits and Seedance 2.5 video generation (text or image first-frame), including task polling and 4K output options. The Runway API secret is not configured in Vercel yet, so live media generation returns a clear not-connected response until `RUNWAYML_API_SECRET` is added. Users must also configure Supabase in Joker and sign in; the API verifies the access token server-side before starting paid generation. The route also verifies a Supabase access token with the user's Supabase Auth project before any paid task can start.
- Mimo viewer maps seven separate 2D source layers and an eyelid overlay; 8 state buttons and state descriptions are present.

## Provider key configuration
The current Vercel environment inventory shows only one `GROQ_API_KEY` variable in each environment (Development, Preview, Production). No numbered Groq fallback keys or Gemini keys are configured yet. Values are masked and have not been validated. The API code supports up to nine keys for each provider, but additional fallback paths remain inactive until the corresponding variables are added in Vercel.

## Verified tests
GitHub Actions run #185 on commit `d76c0fa` passed **67/67 tests**. This includes the new Runway API bridge tests (mocked image generation, video generation, status polling, invalid input, and secret handling). This covers mocked root API behavior, nine-slot Groq key rotation and Gemini fallback, server API behavior, frontend syntax/static checks, Mimo state/layer mappings, and storefront security checks. It is not a live browser-to-Groq or mobile-device test.

## Deployment and provider blockers
- Vercel's Preview deployment API returned HTTP 402 because the free daily deployment limit (more than 100 deployments) was exceeded; retry is available after 24 hours. No new Preview or Production deployment was made.
- Vercel currently has `GROQ_API_KEY` only in its three environments; `RUNWAYML_API_SECRET` is absent. The real image/video endpoints are implemented but cannot start live tasks until the user adds the secret through Vercel's encrypted environment variables.

## New modules and current limits
- `cyber-lab.html` provides local password generation/assessment, SHA-256, URL structure warnings, Base64, and an authorized-site checklist. It intentionally avoids exploit or unauthorized scanning functions.
- `media-studio.html` edits local images (brightness, contrast, saturation, blur, rotation, flips, text overlay, PNG/JPG export), generates sanitized SVG illustrations through the existing AI chat endpoint, and creates AI storyboards as TXT/JSON. This is not photorealistic image generation or AI video rendering.
- `game-studio.html` is now a prompt-driven game production workspace rather than a forced demo. Its initial smoke test is not a full gameplay acceptance test.
- Store has client-side search, sort, and favorites; payment processing still needs a provider, and the real Supabase project still needs migrations and live validation.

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
