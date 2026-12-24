# Joker AI — Development Status

Branch: `feature/joker-full-upgrade`
This is a working checklist, not a claim that any unverified feature is complete.

## Current modules and next acceptance gates

| Module | Current implementation observed | Remaining acceptance gates | Status |
|---|---|---|---|
| Chat and API security | Browser chat history/settings; Groq with Gemini fallback; API handlers and persistent Node tests | Run full browser-to-API tests; verify production/preview origin and deployment routing; validate rate limits and secrets | In progress |
| App creator | Prompt-driven HTML app generation; isolated iframe preview; retries and app/game smoke tests; local project save/reopen/HTML export added (10 projects, 1.2 MB per project cap) | Browser-test persistence and export; test representative outputs on mobile/desktop; strengthen generated-code safety and size limits | Partial |
| Game creator | Prompt-driven HTML game generation; genre and camera choices; game smoke test for runtime errors and input response | Test genres and touch controls across devices; verify scoring/collision/win-loss/restart; add save/reopen/export; reject non-playable outputs | Partial |
| Game Studio | Standalone Canvas driving game with three camera layouts, keyboard/touch controls, difficulty, pause/resume, and per-mode/difficulty best scores saved locally | Add genuinely different game genres/templates, test collision/scoring/restart on devices, and connect saved creator projects | Prototype |
| Store | Product catalog, seller products, cart sync, and orders through Supabase bridge | Apply and verify SQL migrations; test auth/RLS and checkout end-to-end; ensure customers cannot mutate order totals/status; test stock and duplicate items | Partial |
| Video Studio | Local video preview, trim controls, title overlay, format selection, and browser export | Test codec/browser compatibility, audio preservation, mobile behavior, export failure/recovery, and output quality | Prototype |
| Mimo | Main UI chip with eight state labels | Integrate approved visual asset and genuine animated character; verify all eight states and performance | Not integrated |
## Latest development changes

- Browser-supplied chat `system` messages are downgraded to ordinary user messages before either provider call; Gemini no longer receives client-controlled `systemInstruction`.
- Added tests asserting the system-role downgrade for Groq and Gemini. The latest CI run on `0d56713` passed all 13 tests (10 API/provider tests plus frontend and creator/Game Studio syntax/feature checks).
- Added local generated-project save/reopen/HTML export to the creator UI. It stores up to 10 projects in browser localStorage (1.2 MB per project); this is device/browser-local, not cloud storage. Browser-level testing remains pending.
- Game Studio now has pause/resume and locally persisted best scores by camera mode and difficulty. It remains one driving-game prototype with three camera layouts, not three different game genres.
- Storefront client now validates UUIDs and integer quantities, whitelists product/cart fields, and rejects malformed cart rows rather than silently treating them as an empty cart. Checkout SQL now validates the item count, UUID/quantity formats, and customer fields server-side, and stores only name/phone/address.
- Video Studio now rejects files over 500 MB and cleans up media tracks/restores the export control if browser playback or recorder startup fails. Actual browser/device export and audio checks remain outstanding.
- Latest CI run on `72ea394` passed all 18 tests, including API/provider behavior, frontend syntax, and static storefront security regressions. SQL was statically inspected by CI; no live Supabase database migration or transaction test was run.
- CI also parses the inline JavaScript in `index.html` and `game-studio.html`; it does not replace real browser/device interaction tests.
- The frontend still references a branch-specific API Preview deployment URL. It must be updated to the single final Preview deployment URL after the batch is complete; do not point it at a production alias without approval.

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
- Supabase credentials and a live connected project were not verified during this review.
