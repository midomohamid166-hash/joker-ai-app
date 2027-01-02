# Remaining uncounted agents — preparation and live-proof gates

This plan prepares the uncounted agents in the user's requested order. It is not an approval record. The canonical baseline remains **73/250** and consists of seven already approved agents: data-analysis, software-engineering, android-apps, game-development, ui-design, databases, and artificial-intelligence.

## Global proof rules

- Work only on `feature/joker-full-upgrade`. No merge, main, Production, paid service, or deployment is part of this preparation.
- CI proves source contracts and deterministic local tests only. It does not prove the deployed app or an external provider.
- Each live test must run through the normal in-app path on the exact Preview commit being reviewed. Record commit SHA, device/browser, viewport, real action, expected and observed result, and screenshot/video.
- Do not store message text, audio/image payloads, tokens, cookies, or secret values in telemetry/evidence.
- A telemetry event, static marker, mocked response, synthetic browser event, fixture, or simulated success cannot approve a sense or change the count.
- Every sense remains `planned_not_tested` until its real live test passes and an independent reviewer accepts its evidence.

## Agent sequence and acceptance criteria

### 1. Mimo — nine pending senses

The static artwork and state controller do not implement a rigged face or real speech. The current controller maps chat lifecycle states to labels; it does not animate facial features. The static-presentation baseline is already represented in the registry and is not counted again.

1. **التعبير:** trigger loading/thinking/reply/error in real chat; pass only when the matching state label appears and returns correctly. This does not prove facial animation.
2. **الصوت:** currently unsupported. Keep blocked until Mimo produces audible output from a real in-app audio path.
3. **اللمس:** tap Mimo's actual visibility/touch control; verify one real UI change.
4. **المشهد:** load the original artwork in the real character page and chat; verify no broken image.
5. **المكان:** test narrow/wide mobile viewports and rotation; verify containment and no horizontal overflow.
6. **الحالة:** test success, failure, and overlapping requests; stale completions must not overwrite the latest state.
7. **الذاكرة:** currently volatile state only. Do not claim persistence until save/reload/restore works.
8. **التوقيت:** measure real state duration against configured bounds and verify timer cleanup.
9. **السلامة:** submit an unknown state; it must safely fall back to idle without breaking chat.

### 2. Horus — nine pending senses

The dashboard-rendering baseline is already represented in the existing registry and is not counted again.

1. **الأخطاء:** create a controlled app error; the real incident panel must show sanitized type/status/code/time without request content.
2. **الشبكة والمزود:** compare actual HTTP health and safe provider availability with the displayed status; failures must never appear green.
3. **الهوية:** compare displayed agent ID/name/role with the canonical registry; do not expose session secrets.
4. **التوجيه:** navigate between chat and Horus; displayed route must match the actual current route.
5. **الخصوصية:** submit a unique harmless marker and verify it is absent from logs/evidence; never inspect or retain private message content.
6. **المفاتيح:** show configured/missing only; no key value or prefix/suffix may appear.
7. **الموظفين:** run a permitted real workbench task and verify its ledger lifecycle and timestamps; ledger presence alone is not acceptance.
8. **النشر:** read the real `/api/health` response; `commitSha` must exactly match the Preview under test and environment must be Preview.
9. **الحماية:** verify sensitive actions require explicit approval; this test must not execute deletion, key changes, deploy, merge, or promotion.

### 3. Backend services — ten pending senses

The current specialist executor is explicitly static inspection only; it does not start a service or call a live provider.

1. **الشبكة:** identify actual request/fetch/socket references in supplied source; do not infer connectivity.
2. **الطلبات:** locate route/method/request handlers and verify source locations.
3. **الاستجابات:** locate response/status/JSON handling and compare expected status paths.
4. **المصادقة:** identify auth/token/authorization middleware markers; do not claim a token was accepted.
5. **الجلسات:** locate cookie/session/JWT handling; do not claim a live session was created.
6. **قواعد الخدمات:** identify route/middleware/handler/endpoint structure.
7. **الأخطاء:** locate thrown/caught errors and explicit error status handling.
8. **الأداء:** identify timeout/cache/duration markers; no latency claim from static code.
9. **الذاكرة:** identify cache/buffer/memory markers; no runtime memory measurement.
10. **سلامة البيانات:** identify validation/schema/transaction/constraint markers; no database write claim.

Live acceptance requires exercising the real deployed API route with a dedicated test account and harmless data, verifying status/body schema, authentication boundaries, timeout/error handling, and cleanup. CI fixtures are not live evidence.

### 4. Project management

The local executor parses Markdown checkbox tasks and explicit metadata only.

- **قراءة المهام:** real task rows, IDs, titles, and checked state.
- **ترتيب الأولويات:** ready tasks sorted by declared priority.
- **تقدير الوقت:** parse explicit `estimate: Nh`; no inferred estimates.
- **تتبع التقدم:** completed count versus total.
- **توزيع العمل:** declared owners only.
- **كشف المخاطر:** blocked tasks and missing dependencies, not broad business-risk prediction.
- **إدارة الاعتماديات:** missing edges and cycles.
- **الذاكرة:** count memory markers in supplied context only; no persistent project memory.
- **التنسيق:** tasks with both owners and dependencies.
- **قياس الجودة:** duplicate IDs, missing dependencies, and cycles.

Live proof: create a real project plan in the normal workbench, edit task status/priority/owner/dependency, and verify the displayed project state updates correctly and survives only the persistence behavior actually implemented.

### 5. Library and knowledge

The executor currently supports file enumeration, Markdown headings, line-level token matching, links, and retrieval locations. Persistent knowledge memory, external source verification, privacy enforcement, and answer-quality scoring are not implemented by this executor.

- **قراءة الملفات:** read only files supplied/authorized in the actual library path.
- **فهم المحتوى:** extract headings with exact file/line.
- **البحث:** exact token matches, no invented result.
- **الفهرسة:** build an index from actual available content.
- **ربط المصادر:** extract source URLs with locations; extraction is not source validation.
- **الاسترجاع:** return matching snippets with exact source location.
- **ذاكرة المعرفة:** blocked until durable save/retrieve is implemented.
- **التحقق من المصادر:** blocked until independent source verification is implemented.
- **الخصوصية:** blocked until access boundaries and redaction are tested.
- **جودة الإجابة:** blocked until grounded-answer evaluation is implemented.

Live proof: use the in-app library search/open flow on real authorized books, verify the returned title/content/source location, confirm missing books are not fabricated, and test that inaccessible content is not exposed.

### 6. Quality testing

The current executor inventories test files, named test/it cases, requirements, and assert counts. Its execution mode is `not_run`; it does not execute the listed tests or approve quality.

- **فهم المتطلبات:** compare task requirements with the actual acceptance criteria.
- **توثيق الأدلة:** count source assertions and retain their file locations.
- **إعادة الاختبار:** verify test file inventory only; run tests separately in CI.
- **رؤية العيوب، اختبار التفاعل، اختبار المسارات، اكتشاف الأخطاء، قياس الأداء، اختبار التوافق، اعتماد الجودة:** remain blocked until real runtime/browser/device tests and independent review exist.

Live proof: run the selected suite in the normal app/test path, capture actual results, then reproduce a known defect and its fix. No inventory count can be called a passing test.

### 7. Project security

The current executor is a bounded static scan for possible secrets, wildcard CORS, unsafe eval/Function, unsafe HTML sinks, path traversal, disabled TLS, and source markers for auth/permissions/validation. It is not a penetration test.

- **كشف التهديدات:** static pattern hits only.
- **تحليل الصلاحيات:** count auth/RLS/RBAC markers; does not prove enforcement.
- **فحص المدخلات:** count validator/schema markers; does not fuzz inputs.
- **حماية الأسرار:** report count only; never print candidate secret values.
- **مراقبة الشبكة، كشف التلاعب، الاستجابة للحوادث، الخصوصية، التحقق الأمني:** blocked until safe, authorized, functional implementations and tests exist.
- **تدقيق التغييرات:** current executor only knows the supplied workspace file set; it does not prove Git history.

Live proof is restricted to the user's own project and a dedicated test environment: validate owner-scoped access, reject unauthorized inputs, confirm secrets are absent from client bundles/logs, and verify safe incident handling. No third-party targets or destructive tests.

### 8–17. Ten game-lab workers in registry order

The ten workers are distinct prompt/deliverable handlers in `joker-game-art-bridge.js`: character, buildings, world, animals, materials, weather, maps, motion, audio, and QA. Their named senses are currently criteria sent in the worker prompt, not ten independently implemented hardware-like sensors. The bridge validates raster/JSON output shape and keeps results pending visual review; it does not prove a game implementation.

For each worker, execute its actual workbench task, inspect its deliverable in the real game scene, verify the relevant constraints, and record a visual/functional result:
- **رسام الشخصيات:** anatomy, colors, sound cues, pose, motion, balance, design memory, expression, quality.
- **رسام المباني:** facade/signs/materials/dimensions/location/doors/lighting/building context/requirements/quality.
- **رسام المدن والعوالم:** scene/terrain/locations/distances/depth/motion/weather/world continuity/event order/quality.
- **رسام الحيوانات:** anatomy/fur/sound/pose/location/motion/balance/species context/expression/quality.
- **فنان الخامات:** detail/color/texture/reflectance/lighting/surface/motion/material context/specification/quality.
- **فنان الطبيعة والطقس:** weather/light/environment audio/wind/location/seasons/rain-snow motion/climate context/effect timing/quality.
- **رسام الخرائط:** map reading/coordinates/distances/directions/obstacles/routes/terrain/location memory/instructions/accuracy.
- **محرك الشخصيات:** rig/motion reading/joints/audio timing/interaction/balance/physics/motion memory/rhythm/performance.
- **مهندس الصوت:** sound/tone/frequency/level/direction/noise/sync/clip memory/speech/quality.
- **المراجع والمختبر:** visual/audio defects/interaction/location/motion/physics/memory/language/timing/quality acceptance.

A valid PNG/WebP/JPEG or JSON shape is only a format gate. No worker sense passes until the actual asset/behavior is inspected and tested in the target game.

## Joker

Joker's nine new sensory proof tracks remain separately prepared in `docs/joker-nine-senses-live-proof.md`. They are not part of the seven already approved agents. Complete Joker's nine live proofs and independent review before changing 73 to 82.

## Count gates

- Current baseline: **73/250**.
- No preflight, local fixture, CI run, telemetry event, or synthetic browser candidate changes this number.
- After Joker's nine live proofs and independent review: 82.
- Then Mimo's nine: 91.
- Then Horus's nine: 100.
- Backend and all later agents are prepared in registry order; each agent's ten senses require their own real live proof and independent review before they can affect the official count.


## Preparation status

This document and the associated registry/preflight test cover all 17 uncounted agents after Joker: Mimo, Horus, backend-services, project-management, library-knowledge, quality-testing, project-security, and staff-1 through staff-10. The CI preflight asserts complete per-sense definitions and preserves the 73 approved-sense baseline. Passing this CI does not constitute live acceptance.


## Backend services runtime coverage update

- Added real local HTTP execution tests for the repository's actual `/api/health`, `/api/chat`, and `/api/owner` handlers, plus owner-session verification logic. CI checks valid and invalid requests, JSON responses, HTTP error codes, no-store, preview metadata, provider-key secrecy, confirmed-owner identity, anonymous rejection, and local health latency.
- The backend specialist's arbitrary-file executor remains static-inspection-only. These tests exercise Joker's real server handlers; they do not execute arbitrary user-supplied source files or prove a deployed Preview.
- Backend memory remains unimplemented as a server-side service. Mimo's new memory is device-local and must not be described as backend persistence.


## Project-management runtime update

- Added a device-local task engine integrated into Joker chat. It supports task create/list/update/complete, priority ordering, estimates, owners, dependency readiness/blocking/cycle detection, progress summaries, validation, and persistence across page contexts.
- Commands include `أضف مهمة للمشروع: ...`, `اعرض مهام المشروع`, `أكمل مهمة المشروع: P-...`, `أولوية المهمة P-...: عالية`, and `ملخص المشروع`.
- CI tests the actual module functions and storage behavior. This is local to the device; it is not a cloud project-management integration and does not replace an external PM system.


## Library and knowledge runtime update

- Added a device-local knowledge library integrated into Joker chat. It supports add/list/search/delete, lexical ranking, exact excerpts, source IDs, HTTPS URL syntax checks, local persistence, prompt-context retrieval on explicit library questions, and rejection of credential-like secrets.
- Sources remain marked `unverified`: the module does not fetch or validate external publishers. It also does not yet import arbitrary files from the library UI or evaluate the semantic correctness of generated answers.
- CI tests persistence, retrieval ranking, commands, privacy, and URL validation. This is local storage, not cloud synchronization.


## Quality-testing runtime update

- Added a fixed allowlist Node test runner. It executes only Joker's approved core regression files, with a bounded timeout and sanitized environment; arbitrary commands or paths are rejected.
- The quality specialist can request `runSuite: true, suite: core` and receives actual pass/fail counts and elapsed time. The core suite covers Mimo voice/memory, project manager, library, backend HTTP routes, owner sessions, and health/privacy behavior.
- Browser interaction and cross-device compatibility are still separate/incomplete; passing the core suite does not auto-approve quality or certify the entire app.


## Local execution implementation updates

- **Project management:** `joker-project-manager.js` is now connected to Joker chat commands. It supports local task CRUD, priority sorting, estimates, owners, dependency blocking/cycle detection, progress summaries, and device-local persistence. `server/tests/project-manager.test.cjs` covers the functions; `tests/project-manager-chat.browser.cjs` covers the real chat path. It is not a cloud project-management integration.
- **Library and knowledge:** `joker-library.js` is connected to Joker chat for local source add/list/search/delete and retrieval context. It records HTTPS links as unverified and blocks common credential patterns. `server/tests/library-knowledge.test.cjs` and `tests/library-chat.browser.cjs` cover the local functions and UI path. External source verification, semantic answer grading, file import workflows, and cloud sync remain unimplemented.
- **Quality testing:** the executor can run an explicit allowlisted core suite through `lib/joker-quality-runner.js`, returning actual node:test counts and duration. Browser/device compatibility and independent approval remain separate.
- **Project security:** the executor can run `lib/joker-security-runner.js` against actual local API handlers for CORS, credential secrecy, health/chat/owner behavior, and related HTTP paths. This is a bounded local API security suite, not a penetration test; runtime tamper detection and incident response automation remain unimplemented.
- These are implementation candidates only. Their CI results must pass on the current branch head; none of these changes changes the official 73/250 count or approves a sense.
