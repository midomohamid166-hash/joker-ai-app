# Joker AI — Development Status

Branch: `feature/joker-full-upgrade`
Latest verified code commit: `b827b2046da2b49e8e1ba3fe7a73b8ecf888585b`
This is a working checklist, not a claim that any unverified feature is complete.

## Current modules and next acceptance gates

| Module | Current implementation observed | Remaining acceptance gates | Status |
|---|---|---|---|
| Joker Skills Router | Local intent routing for defensive security, software engineering, game design, UI/UX, research, and general prompts; adds task guidance without claiming separate agents | More intent coverage and conflict-resolution tests as new skills are added | Implemented and CI-tested |
| Joker local memory | Explicit-consent, device-local memory with save/list/search/ask commands, ranked recall, bounded storage, deduplication, deletion API, and graceful storage-failure handling | Current Preview deployment and real-device acceptance; cloud sync is intentionally not enabled for memory | Implemented and CI-tested |
| Chat and API security | Browser chat history/settings; same-origin root `/api/chat` and `/api/health`; up to nine Groq keys with Gemini fallback/key pool; server-owned persona allowlist; automated tests for both root and server handlers | Test the current branch Preview end-to-end from browser through `/api/chat`; verify live provider credentials and rate-limit behavior | In progress |
| Image Studio | Local image adjustments and export; AI SVG illustration; Runway `nano_banana_3` text-to-image and reference-image editing with server-side task polling, PNG output up to the model's 2K profile; requires verified Supabase sign-in | Add `RUNWAYML_API_SECRET` to Vercel; verify a real paid/credited generation, reference edits, and mobile download | Blocked on provider key |
| Cyber Lab | Defensive local tools: secure password generation, heuristic strength meter, SHA-256, URL-structure warnings, Base64, authorized-site checklist, and a real same-origin security-header audit; global baseline response headers configured in `vercel.json` | Add a controlled, authenticated audit service for domains the user owns; current tools intentionally do not perform remote scanning or exploitation | In progress |
| App creator | Prompt-driven HTML app generation; isolated iframe preview; retries and app/game smoke tests; local project save/reopen/HTML export (10 projects, 1.2 MB cap); dedicated website, dashboard, business-system, portfolio, chat, and store project profiles; home module launcher | Browser-test persistence and export; test representative outputs on mobile/desktop; strengthen generated-code safety and size limits | Partial |
| Game creator | Prompt-driven HTML game generation; genre and camera choices; game smoke test for runtime errors and input response; local save/reopen/export shared with app creator | Test genres and touch controls across devices; verify scoring/collision/win-loss/restart; reject non-playable outputs | Partial |
| Game Studio | Replaced the forced driving demo with an AI game-production workspace: user-defined idea, genre, camera, scale, visual direction, feature selection, sandboxed HTML preview, initial runtime probe, local project save/open, and HTML export | Verify generated games across representative genres, validate full play loops/controls/progression, improve output size beyond the chat response cap, and run mobile browser acceptance | In progress |
| Store | Multi-seller product catalog, seller products/orders, cart sync, atomic checkout RPC, strict UUID/quantity validation, search, sorting, and locally saved favorites | Apply and verify SQL migrations on a real Supabase project; test auth/RLS, cross-user isolation, stock races, duplicate-item behavior, and connect a payment provider | Partial |
| Video Studio | Local video preview, trim controls, title overlay, format selection, WebM export, 500 MB input cap, and startup-failure cleanup. Media Studio now supports Runway Seedance 2.5 text-to-video and image-to-video, 4K ratios, audio, task polling, verified Supabase sessions, plus AI storyboards | Add `RUNWAYML_API_SECRET` to Vercel; verify real generation/4K output/audio and mobile download | Blocked on provider key |
| Mimo | Viewer is configured for seven aligned 4K WebP layers: background, two cape halves, body, two arms and head; separate eyelid overlay; eight state controls | Generate the 4K WebP layers from the supplied 1024×1536 masks and 2731×4096 reference, commit them under `assets/mimo/2d/`, then test the live rig on mobile | Blocked on 4K binary assets |
## Deployment and provider blockers
- Vercel rejected the Preview deployment request with HTTP 402: the team's free daily deployment quota is over 100 deployments; the API advised retrying after 24 hours. No Preview was created by this batch, and Production was not touched.
- Vercel environment inventory currently contains only `GROQ_API_KEY` across Development/Preview/Production. No `RUNWAYML_API_SECRET` or `RUNWAY_API_KEY` is configured. The Runway endpoint is implemented and mock-tested, but live image/video generation remains blocked until the key is supplied securely through Vercel Environment Variables. The media page also requires the user to configure Supabase in Joker settings and sign in; the API verifies the session before starting any paid task.

## Latest development changes

- Added `joker-memory.js` to both the live `chat.html` route and the alternate `index.html` route. Users can explicitly save notes with `احفظ في ذاكرة جوكر: ...`, list/search them locally, or use `اسأل ذاكرتي: ...`. Normal chat automatically adds at most three relevant saved notes to the provider request, with an explicit UI disclosure. The full memory stays on the current browser/device, stores at most 100 notes of up to 2,000 characters each, deduplicates repeated notes, and never saves automatically. Passwords and API keys are explicitly discouraged.
- Added `joker-skills.js`, a local task router for defensive security, software engineering, game design, UI/UX design, research, and general requests. It appends short task guidance to the live chat prompt; it is not a separate agent and does not itself execute tools. The ambiguous UI/coding keyword overlap was found by a failing test and corrected.
- Added unit coverage for local memory behavior and browser automation that disables the network, saves a note, lists/searches it, reloads the app, and confirms persistence offline. GitHub Actions server test run #289 passed 80/80 tests; specialist memory/skill tests in mobile browser run #99 passed 12/12; the same browser run verified offline save/search/reload, relevant-only automatic recall to a mocked AI endpoint, and opening all eight home sections. No new Vercel Preview was deployed.

- Added `cyber-lab.html` with local defensive security tools; it does not scan or exploit third-party systems.
- Added `media-studio.html`: local image editing/export, AI-generated sanitized SVG illustrations through `/api/chat`, Runway Nano Banana image generation/reference edits, Seedance 2.5 video generation (text or first-frame), 4K ratio options, audio, task polling, and AI storyboard/shot-list export. Runway API credentials are not currently configured in Vercel, so real media jobs correctly report provider-not-connected until the secret is added.
- Replaced the standalone Game Studio driving demo with a user-directed AI game builder. It generates a standalone HTML game, previews it in a sandboxed iframe, runs a basic runtime probe, and supports local save/open/export. Real device and genre-level acceptance remains pending.
- Expanded the home screen and desktop/mobile navigation to expose all major studios.
- Store catalog now supports text search, price/name sorting, and device-local favorites; payments remain unconfigured and checkout currently records orders only.
- Added `api/runway.js`, which keeps `RUNWAYML_API_SECRET` server-side, validates generation requests, enforces a best-effort per-instance generation throttle, and polls Runway tasks without exposing credentials.


- Browser-supplied chat `system` messages are rejected. Persona selection is sent as a short ID and resolved against a server-owned allowlist; Groq and Gemini receive only server-owned system instructions.
- Added tests for trusted persona injection, rejection of browser-supplied system roles, and fallback to the default persona for unknown IDs. CI on `746d6b3` passed all 21 tests (API/provider behavior, frontend syntax, creator/Game Studio/Video Studio checks, and static storefront security regressions).
- Added local generated-project save/reopen/HTML export for both generated apps and games. It stores up to 10 projects in browser localStorage (1.2 MB per project); this is device/browser-local, not cloud storage. Browser-level testing remains pending.
- Fixed creator status messaging: if local storage fails or is full, the UI no longer claims the generated project was saved; it tells the user to export it instead.
- Game Studio now has pause/resume and locally persisted best scores by camera mode and difficulty. It remains one driving-game prototype with three camera layouts, not three different game genres.
- Storefront client now validates UUIDs and integer quantities, whitelists product/cart fields, and rejects malformed cart rows rather than silently treating them as an empty cart. Checkout SQL validates the JSON array type before calling `jsonb_array_length`, validates item count, UUID/quantity formats, and customer fields server-side, and stores only name/phone/address.
- Video Studio now rejects files over 500 MB and cleans up media tracks/restores the export control if browser playback or recorder startup fails. Actual browser/device export and audio checks remain outstanding.
- Latest CI run on `db96db8` (GitHub Actions run `51711573856`, run #86) passed all 36 tests with zero failures. Coverage includes same-origin root API routes, nine-slot Groq key rotation, Gemini fallback, Mimo's eight state controls and 2D rig layer mapping, frontend syntax, creator/Game Studio/Video Studio checks, and storefront security regressions.
- Enabled and verified a Vercel Firewall rule on the server project: POST `/api/chat` is limited to 30 requests per 60 seconds per client IP; excess requests are denied. This is a project-level rule, and live behavior still needs a request test. SQL was statically inspected by CI; no live Supabase database migration or transaction test was run.
- CI parses inline JavaScript in the main UI, Game Studio, Video Studio, and Supabase bridge; it does not replace real browser/device interaction tests.
- Chat now rejects any client-supplied `system` role and ignores arbitrary persona text; only the five server-defined persona IDs are accepted. The app/game creator now sends its generation rules as ordinary user content so its requests remain compatible with this boundary. This removes the previous client-controlled system-prompt trust boundary.
- Fixed the generated project export filename sanitizer to preserve Arabic and other Unicode letters/digits.
- The user supplied `mimo-rig-package.zip`, containing seven 1024×1536 RGBA layer masks (`background`, `cape-left`, `cape-right`, `body`, `arm-left`, `arm-right`, `head`) and a motion-preview GIF; `mimo-assets.zip` contains a 2731×4096 reference. The viewer now expects seven 4K WebP files with matching names, but those WebP files have not yet been generated or committed. The GIF is only a preview and is not used instead of independent part animation. No GLB model was supplied.
- Vercel environment-variable inventory for `joker-ai-app` currently lists only `GROQ_API_KEY` in Development, Preview, and Production. No `GROQ_API_KEY_2`…`_8` or `GEMINI_API_KEY` entries are present. Secret values remain hidden, so their validity has not been verified; the new rotation/fallback code will use additional keys once they are configured.
- The main frontend's exact API paths are same-origin: `const API="/api/chat"` and `const HEALTH="/api/health"` in `index.html`. The root `api/chat.js` handler rotates through `GROQ_API_KEY` plus `_1`…`_8`, then falls back to `GEMINI_API_KEY` plus `_1`…`_8`; health checks both pools without exposing values. The separate `server/api/` project is not the URL used by the current frontend. Do not switch the frontend to an external server alias. The latest recorded frontend Preview for this branch is still commit `65817a1`, older than this code; no current-code Preview has been verified.

## Required release checks

- Run API unit tests and record the exact CI result.
- Run creator smoke tests for at least one app and one game; do not count iframe load alone as success.
- Test store flows against a configured Supabase project; SQL-only validation is not an end-to-end test.
- Test video export in supported browsers and on a mobile viewport.
- Run responsive/accessibility/security checks and inspect the final diff.
- Create one Preview deployment only after the full batch passes. Do not change `main` or Production without explicit approval.

## Important limitations

- Generated creator projects run in an isolated iframe. Local save/reopen/export was added on the development branch; it is browser-persistent on the same device only, not cloud-synced, and still needs a real browser acceptance test.
- The standalone Game Studio is a playable prototype, not a general-purpose game generator.
- A code-level video export implementation does not prove codec support on every browser/device.
- Supabase credentials and a live connected project were not verified during this review. The SQL is statically checked only; it has not been applied to the user's database.
- The latest recorded frontend Preview for this branch is still commit `65817a1`. No Preview has been created for the current code because the binary Mimo layers and real browser/mobile acceptance gates are still outstanding.
- The chat endpoint has a Vercel Firewall rule limiting POST `/api/chat` to 30 requests per 60 seconds per client IP. The unit tests mock Groq/Gemini responses; they do not prove the live secret values or a successful browser-to-provider request. Final verification must use one consolidated Preview after the remaining gates pass.
