# Joker AI — Development Status

Branch: `feature/joker-full-upgrade`
This is a working checklist, not a claim that any unverified feature is complete.

## Current modules and next acceptance gates

| Module | Current implementation observed | Remaining acceptance gates | Status |
|---|---|---|---|
| Chat and API security | Browser chat history/settings; Groq with Gemini fallback; API handlers and persistent Node tests | Run full browser-to-API tests; verify production/preview origin and deployment routing; validate rate limits and secrets | In progress |
| App creator | Prompt-driven HTML app generation in the main UI; isolated iframe preview; retries and smoke test for chat/store/general app interactions | Test representative generated apps on mobile and desktop; improve test coverage; add project save/reopen/export; validate generated code safety and size limits | Partial |
| Game creator | Prompt-driven HTML game generation; genre and camera choices; game smoke test for runtime errors and input response | Test genres and touch controls across devices; verify scoring/collision/win-loss/restart; add save/reopen/export; reject non-playable outputs | Partial |
| Game Studio | Standalone Canvas driving game with keyboard and touch controls and difficulty settings | Add more game templates/genres, pause/resume, persistent scores, responsive device testing, and connect saved projects from creator | Prototype |
| Store | Product catalog, seller products, cart sync, and orders through Supabase bridge | Apply and verify SQL migrations; test auth/RLS and checkout end-to-end; ensure customers cannot mutate order totals/status; test stock and duplicate items | Partial |
| Video Studio | Local video preview, trim controls, title overlay, format selection, and browser export | Test codec/browser compatibility, audio preservation, mobile behavior, export failure/recovery, and output quality | Prototype |
| Mimo | Main UI chip with eight state labels | Integrate approved visual asset and genuine animated character; verify all eight states and performance | Not integrated |
## Required release checks

- Run API unit tests and record the exact CI result.
- Run creator smoke tests for at least one app and one game; do not count iframe load alone as success.
- Test store flows against a configured Supabase project; SQL-only validation is not an end-to-end test.
- Test video export in supported browsers and on a mobile viewport.
- Run responsive/accessibility/security checks and inspect the final diff.
- Create one Preview deployment only after the full batch passes. Do not change `main` or Production without explicit approval.

## Important limitations

- Generated creator projects currently run in an in-memory iframe preview; no persistent project library/export flow was found in the inspected creator path.
- The standalone Game Studio is a playable prototype, not a general-purpose game generator.
- A code-level video export implementation does not prove codec support on every browser/device.
- Supabase credentials and a live connected project were not verified during this review.
