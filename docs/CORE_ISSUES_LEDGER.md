# Joker AI Core Issues Ledger

**Repository:** `midomohamid166-hash/joker-ai-app`
**Repair branch:** `work/joker-core-repair-20261229`
**Base branch:** `feature/joker-full-upgrade`
**Base SHA:** `0a6c8a81f6a6c0437791d8e83ef941e65fde5b90`
**Policy:** No writes to `main` or Production. No merge to the development branch without owner approval. No key creation, deletion, transfer, revocation, or value disclosure. Feature work paused until core issues close.

| ID | Problem | Status | Owner | Root cause / evidence | Next step | Closure evidence |
|---|---|---|---|---|---|
| JKR-001 | Development branch access / 404 | DIAGNOSED | Repair agent | Repository and `feature/joker-full-upgrade` exist at the base SHA above. Earlier 404 came from requesting non-existent path `api/index.js`; actual chat entry points include `api/chat.js` and `server/api/chat.js`. PR #18 is open from `fix/core-memory-mimo` to `feature/joker-full-upgrade`. | None for branch restoration; no restoration needed. | GitHub branches API, repository metadata, PR #18 metadata, and tree listing. |
| JKR-002 | Provider key discovery, ordering, rotation, and failure classification | IN PROGRESS | Repair agent | Existing code used fixed numeric ceilings for provider keys. Required order: Groq, Gemini, OpenRouter. | Implement unbounded name-based discovery, safe per-attempt failure classes, backoff and hard attempt/time limits; run unit tests. | Commit SHA, passing automated tests, no secret values in output. |
| JKR-003 | Inventory of key variable names across Vercel projects and GitHub Secrets/Variables | BLOCKED: ACCESS NOT VERIFIED | Account integrations owner / repair agent | No verified inventory has been retrieved yet. Secret values must never be read or printed. | Discover authorized Vercel and GitHub environment/secret metadata tools; list names and scopes only. Do not mutate credentials. | Redacted inventory showing project/repository, environment, variable name, provider, usage status, duplicate-name status, and value-duplicate status as confirmed/unconfirmed. |
| JKR-004 | Mimo must be centrally dispatched by Joker only; no local/offline reply and no studio dispatch | OPEN | Repair agent | Runtime behavior and all fallback paths have not yet been audited end-to-end. | Trace Mimo UI/API and remove local autonomous fallback; require central `/api/chat` response and explicit connection error. | Automated tests proving offline/failure produces no local reply and no studio dispatch. |
| JKR-005 | Automatic owner-session verification and owner-only provider diagnostics | OPEN | Repair agent | Server-side authenticated owner identity and authorization have not yet been verified. | Inspect auth/session implementation and account identity mapping; never request session IDs, tokens, passwords, or keys in chat. | Tests proving owner-only access and denial for guest/non-owner sessions; diagnostics contain names/status only. |
| JKR-006 | Attach saved memory to next message; merge local and cloud memory; authenticated-account persistence | OPEN | Repair agent | Save/retrieve and merge behavior have not yet been validated with a registered test account. | Trace memory pipeline and account auth; build isolated tests for write, next-turn retrieval, merge, close/reopen persistence. | Passing account-backed local/cloud integration tests and same-conversation evidence. |
| JKR-007 | Same-deployment live provider and full core E2E proof, including mobile screenshot | OPEN | Repair agent | No current verified deployment/commit parity or live end-to-end evidence is available. | Only after code/test readiness: deploy Preview from repair branch, verify exact deployment SHA, test all providers, key rotation, provider failover, all-provider failure UI, and mobile screenshot. | Deployment SHA matches tested commit; live tests for Groq/Gemini/OpenRouter and failover; all-fail error visible with no local reply; validated mobile screenshot. |

## Reporting rules
- Every update must include issue ID, status, evidence, next step, and accountable owner.
- Blocked must include the specific missing permission/tool, proof, safe alternative, and responsible party.
- Do not mark an issue closed without reproducible test evidence.
- Never include credential values, session tokens, passwords, or secret material in this ledger.