# Joker AI — Development Status

Branch: `feature/joker-full-upgrade`
Latest verified code commit: `230a64c4ad79ce7f6c07ec47cb8dd7252c6856cd`
This is a working checklist, not a claim that any unverified feature is complete.

## Current modules and next acceptance gates

| Module | Current implementation observed | Remaining acceptance gates | Status |
|---|---|---|---|
| Chat and API security | Browser chat history/settings; Groq with Gemini fallback; API handlers and persistent Node tests | Run full browser-to-API tests; verify preview origin and deployment routing; validate secrets and test the deployed rate-limit behavior | In progress |
| App creator | Prompt-driven HTML app generation; isolated iframe preview; retries and app/game smoke tests; local project save/reopen/HTML export added (10 projects, 1.2 MB per project cap) | Browser-test persistence and export; test representative outputs on mobile/desktop; strengthen generated-code safety and size limits | Partial |
| Game creator | Prompt-driven HTML game generation; genre and camera choices; game smoke test for runtime errors and input response; local save/reopen/export shared with app creator | Test genres and touch controls across devices; verify scoring/collision/win-loss/restart; reject non-playable outputs | Partial |
| Game Studio | Standalone Canvas driving game with three camera layouts, keyboard/touch controls, difficulty, pause/resume, and per-mode/difficulty best scores saved locally | Add genuinely different game genres/templates, test collision/scoring/restart on devices, and connect saved creator projects | Prototype |
| Store | Product catalog, seller products, cart sync, atomic checkout RPC, read-only customer order policies; strict UUID/quantity validation, whitelisted product/cart fields, server-side checkout/customer validation | Apply and verify SQL migrations on a real Supabase project; test auth/RLS, cross-user isolation, stock races, and duplicate-item behavior | Partial |
| Video Studio | Local video preview, trim controls, title overlay, format selection, WebM export, 500 MB input cap, and startup-failure cleanup | Test codec/browser compatibility, audio preservation, mobile behavior, export failure/recovery, and output quality on real devices | Prototype |
| Mimo | Main UI chip with eight state labels; no approved robot model or source image is present in the repository or retrievable Library files | Integrate the exact approved reference asset and genuine animation; verify all eight states and performance | Blocked on source asset |
## Latest development changes

- Browser-supplied chat `system` messages are rejected. Persona selection is sent as a short ID and resolved against a server-owned allowlist; Groq and Gemini receive only server-owned system instructions.
- Added tests for trusted persona injection, rejection of browser-supplied system roles, and fallback to the default persona for unknown IDs. CI on `746d6b3` passed all 21 tests (API/provider behavior, frontend syntax, creator/Game Studio/Video Studio checks, and static storefront security regressions).
- Added local generated-project save/reopen/HTML export for both generated apps and games. It stores up to 10 projects in browser localStorage (1.2 MB per project); this is device/browser-local, not cloud storage. Browser-level testing remains pending.
- Fixed creator status messaging: if local storage fails or is full, the UI no longer claims the generated project was saved; it tells the user to export it instead.
- Game Studio now has pause/resume and locally persisted best scores by camera mode and difficulty. It remains one driving-game prototype with three camera layouts, not three different game genres.
- Storefront client now validates UUIDs and integer quantities, whitelists product/cart fields, and rejects malformed cart rows rather than silently treating them as an empty cart. Checkout SQL validates the JSON array type before calling `jsonb_array_length`, validates item count, UUID/quantity formats, and customer fields server-side, and stores only name/phone/address.
- Video Studio now rejects files over 500 MB and cleans up media tracks/restores the export control if browser playback or recorder startup fails. Actual browser/device export and audio checks remain outstanding.
- Latest CI run on `230a64c` (GitHub Actions run `51657877993`, run #45) passed all 24 tests with zero failures, including trusted persona handling, creator save-failure behavior, and storefront SQL/client security regressions.
- Enabled and verified a Vercel Firewall rule on the server project: POST `/api/chat` is limited to 30 requests per 60 seconds per client IP; excess requests are denied. This is a project-level rule, and live behavior still needs a request test. SQL was statically inspected by CI; no live Supabase database migration or transaction test was run.
- CI parses inline JavaScript in the main UI, Game Studio, Video Studio, and Supabase bridge; it does not replace real browser/device interaction tests.
- Chat now rejects any client-supplied `system` role and ignores arbitrary persona text; only the five server-defined persona IDs are accepted. The app/game creator now sends its generation rules as ordinary user content so its requests remain compatible with this boundary. This removes the previous client-controlled system-prompt trust boundary.
- Fixed the generated project export filename sanitizer to preserve Arabic and other Unicode letters/digits.
- Mimo cannot be faithfully integrated from the current repository state: the approved visual reference/model asset is absent from the repo and was not found in the accessible Library search. A generic substitute would violate the approved design.
- The frontend references the branch-specific API alias `joker-ai-server-v2-git-feature-joker-full-upgrade-joker-994d.vercel.app`. The frontend Preview origin is `joker-ai-app-git-feature-joker-full-upgrade-joker-994d.vercel.app`. A branch-scoped Preview `ALLOWED_ORIGIN` was added to the server project for that exact frontend origin; it takes effect only on the next server Preview deployment. The current server alias still points to commit `c9721c8`, so the new CORS setting and code have not yet been exercised together. Do not point the frontend at a production alias without approval.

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
- The latest server Preview deployment is still built from commit `c9721c8`, older than the security/chat changes. No new Preview was created because the full release batch is not complete.
- The chat endpoint now has Vercel Firewall rate limiting (30 POSTs/minute/IP). Final frontend Preview origin and API routing verification remain pending; CORS is not authentication.
