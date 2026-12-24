# Joker AI — Handoff Summary

Snapshot branch: `feature/joker-full-upgrade`
Snapshot commit before this summary: `be81f3519b79ada8e723e0b6582cd97a439a5685`
Repository: https://github.com/midomohamid166-hash/joker-ai-app

## What the project contains
- `index.html`: main Joker application UI and chat experience.
- `server/api/`: chat and health API handlers.
- `server/tests/`: automated API, frontend, and storefront-security tests.
- `supabase/`: client bridge and SQL schema/security/storefront migrations.
- `store.html`: storefront and checkout UI.
- `game-studio.html`: standalone Canvas driving-game prototype.
- `video-studio.html`: browser-based video preview/edit/export prototype.
- `mimo-3d.html` and `assets/mimo/`: Mimo integration page and animation metadata.
- `.github/workflows/server-tests.yml`: CI workflow.
- `PROJECT-STATUS.md`: detailed development status and release gates.

## Completed / implemented (code-level)
- Chat rejects browser-supplied system-role messages and uses server-owned persona IDs/instructions.
- Groq primary provider with Gemini fallback.
- Creator flows for generated HTML apps/games, isolated iframe preview, local save/reopen/export.
- Game Studio driving prototype with camera layouts, touch/keyboard controls, pause/resume, local best scores.
- Store catalog/cart/checkout code with validation and SQL-side checks.
- Video Studio local preview, trim/title/format controls and WebM export handling.
- Vercel Firewall rule configured for POST /api/chat: 30 requests per 60 seconds per client IP.
- CI was reported as passing 24 tests on commit 230a64c (see detailed status); this does not establish that every current-branch feature passed in a fresh run.

## Not finished / must be verified
- Full browser-to-API and deployed Preview origin/routing verification.
- App/game creator browser persistence/export and representative mobile/desktop tests.
- Store SQL migrations must be applied and tested against a real Supabase project, including RLS and checkout concurrency.
- Video export/audio/codec compatibility and mobile testing.
- Game Studio needs more genuinely distinct game genres and full scoring/collision/restart acceptance tests.
- Security and safety review of generated code, plus responsive/accessibility checks.
- One consolidated Preview deployment after release gates pass. Do not modify main or Production without explicit approval.

## Mimo status — important
- The repository does not contain the approved final Mimo source/model asset needed for faithful integration.
- The prior local Mimo 2D puppet experiment and ten motion GIFs were generated outside this repository and are NOT integrated into Joker.
- The ten requested motions are prototypes, not an approved production rig; eye/arm symmetry and gesture quality still require visual review and correction.
- Do not claim Mimo is complete until the approved source art is available, the rig is integrated, and all eight UI states plus the ten motion behaviors are tested in the actual app.

## Snapshot inventory
The development branch snapshot contains 30 Git tree entries (files and directories). This archive is the committed repository snapshot only; it does not include local uncommitted files, private environment variables, Supabase secrets/data, or Vercel account configuration.

## Safe next steps
1. Review this snapshot and current branch diff.
2. Run the repository CI tests against this exact commit.
3. Complete the outstanding browser, mobile, Supabase, and deployment acceptance gates.
4. Integrate and validate Mimo only after its approved source art and rig are ready.
5. Deploy one Preview after all checks pass; never deploy Production or update main without explicit approval.
