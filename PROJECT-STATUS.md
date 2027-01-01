## آخر إثبات ميداني — 2027-01-01

- Commit الاختبارات: `61be2235a1e3b09bfc892edeb36142d4265af5c2` على فرع `feature/joker-full-upgrade`.
- التشغيل `53208967875` نجح بالكامل، وArtifact `18429332425` يحتوي تقرير الحواس واللقطات.
- **جوكر:** 2 PASS (لمس فعلي، وحفظ/استرجاع وحدة `JokerMemory`) و8 PARTIAL؛ لا FAIL ولا BLOCKED. حقن الذاكرة في إجابة النموذج وفهم الصورة والصوت والرد الحي ما زالت غير مثبتة.
- **حورس:** تم الانتقال من الرئيسية إلى `horus-eye.html` بلمسة هاتف فعلية، ثم تشغيل زر «فحص حواس حورس العشرة» بلمسة/نقرة فعلية. 9 نتائج PARTIAL مرشحة، وحاسة الهوية BLOCKED لعدم وجود جلسة Supabase حقيقية. لا يوجد اعتماد جديد. الفحوصات لا تزال مرشحة للمراجعة المستقلة.
- **ورشة التطوير:** 14 مهمة و140 سجل حاسة عبر واجهة الهاتف، دون فشل. الخدمات الخلفية وإدارة المشاريع: 10 نتائج لكل منهما عبر التحليل المحلي، دون استدعاء أي مزود؛ الوضع `static-inspection-only` وليس تنفيذًا حيًا.
- **قاعدة البيانات:** `53205321388` نجح في 10/10 عمليات PostgreSQL 16، وتدقيق السجل المستقل طابق 7 وكلاء و73 حاسة.
- **ميمو:** الاختبارات والوثائق تصف الحالة الثابتة فقط. لا GLB ولا طبقات أطراف أصلية؛ الحركة الحقيقية لم تُسلّم ولم تُحتسب.
- العدد الرسمي لم يتغير: **73/250، 7/25**. لم يتم دمج أو نشر أو Promote، ولم تُكتب تغييرات إلى `main` أو Production.

---

## آخر تحديث للحواس — 2027-01-01

- آخر Commit: `eb8ae98b698fdfa1763950823389024c4c69b1f9` على `feature/joker-full-upgrade`.
- العدد الرسمي ثابت: **73/250 حاسة، 7/25 وكلاء**؛ لا اعتماد جديد.
- جوكر: اختبار الحواس العشر داخل `chat.html` نجح في التشغيل `53207926533`: **2 PASS، 8 PARTIAL، 0 BLOCKED، 0 FAIL**. اللمس الفعلي فتح استوديو البرامج، ووحدة `JokerMemory` اجتازت حفظ/قراءة/مطابقة/تنظيف عنصر من خلال نسخة جديدة. لا يثبت هذا حقن الذاكرة في رد النموذج.
- عين حورس: الفحص الفعلي من الرئيسية إلى لوحة حورس عبر لمسة هاتف نجح، وأظهر 25 وكيلًا و250 قناة. شُغلت الحواس العشر: **9 نتائج مرشحة PARTIAL، وحاسة الهوية BLOCKED** لعدم وجود جلسة Supabase حقيقية. لا اعتماد رسمي. زر «تشغيل الكل» ما زال يتلقى اعتراضًا من طبقة اللوحة، لذلك شغّل الاختبار معالج الزر عبر DOM؛ إصلاح قابلية النقر ما زال مطلوبًا.
- الخدمات الخلفية وإدارة المشاريع: ورشة التطوير نفذت تحليلًا محليًا لعشر نتائج لكل وكيل دون استدعاء أي مزود (0 provider calls). الوضع `static-inspection-only`; لا تشغيل لكود المشروع، ولا اعتماد.
- إثبات ورشة الهاتف في نفس التشغيل: 14 مهمة، 140 سجل حاسة، 8 وكلاء، 0 فشل. Artifact `18429555249` يحتوي التقرير واللقطات.
- قاعدة البيانات: تشغيل PostgreSQL 16 `53205321388` نجح بـ10/10 عمليات حقيقية، ومراجعة السجل طابقت 7 وكلاء و73 حاسة.
- ميمو: الموجود صورة مسطحة وواجهة ثابتة فقط؛ لا طبقات أطراف مستقلة ولا GLB. تم تصحيح الوثائق واسم الاختبار ليصرحا بالحقيقة. الحركة الحقيقية ما زالت BLOCKED وتحتاج ملفات طبقات أصلية أو GLB؛ لا تُحتسب اختبارات الثبات كحركة.
- لا نشر أو دمج أو Promote، ولا كتابة إلى `main` أو Production، ولا تكلفة أو تغيير أسرار.

**حالة الدفعة:** لم يكتمل أي وكيل جديد 10/10 مع مراجعة مستقلة. استمر العمل على بقية الحواس، واترك ميمو للحين الذي تتوفر فيه أصول الحركة الحقيقية.

---

## متابعة الحواس — 2027-01-01

- الفرع: `feature/joker-full-upgrade` فقط. آخر Commit وقت تسجيل هذا التحديث: `e7d63ef0392f5f906c115ededbe30c245ee4a418`.
- العدد الرسمي لا يتغير: **73/250 حاسة، 7/25 وكلاء**. لم يُعتمد أي وكيل جديد في هذه الدفعة.
- اختبار الحواس داخل `chat.html` نجح على التشغيل `53205971210`، والـArtifact `18427523338`. نتيجة حواس جوكر العشر: 2 PASS (اللمس الفعلي، وجولة حفظ/استرجاع وحدة JokerMemory)، و8 PARTIAL، و0 BLOCKED، و0 FAIL. نجاح اللمس لا يثبت حركة ميمو، ونجاح وحدة الذاكرة لا يثبت حقن الذاكرة في رد النموذج.
- اختبار الواجهة يثبت أن `api/health.js` الفعلي أعاد 200 على نفس Commit، مع عدم وجود أخطاء صفحة أو طلبات. لا يوجد إثبات محادثة نموذج حي في هذا الاختبار، لذا الجودة PARTIAL.
- فحص الحركة سجّل حركة مؤشر الفأرة في واجهة المحادثة؛ حركة ميمو/الشخصية أو محاكاة فيزيائية ما زالت غير مثبتة. العين والأذن وفهم اللغة والموقع والتوقيت والفيزياء ما زالت PARTIAL.
- ورشة التطوير: `specialist-workbench.browser.cjs` مرّر 14 مهمة و140 سجل حاسة عبر واجهة الهاتف، دون فشل. الخدمات الخلفية وإدارة المشاريع ظهرتا بعشر نتائج لكل منهما عبر خيار التحليل المحلي دون نموذج؛ صفر استدعاءات مزود. هذه نتائج تحليل ساكن فقط وليست تنفيذًا حيًا ولا اعتمادًا.
- PostgreSQL 16: تشغيل `53205321388` نجح، وشمل 10 عمليات قاعدة بيانات حقيقية، ومراجعة السجل المستقل، وإظهار الدليل داخل ورشة جوكر. تدقيق السجل طابق 7 وكلاء و73 حاسة و10 سجلات معلقة.
- اختبارات الوكلاء المتخصصين، مساحة العمل على أندرويد، ومحرك الحواس نجحت على Commit `e7d63ef`. اختبار حركة ميمو ناجح كاختبار للنسخة الثابتة فقط؛ لا يثبت الحركة المطلوبة.
- إصلاح رأس المحادثة للهاتف، عرض أدلة حورس القديمة، وتصحيح إعادة الإثبات موثق في سجل الخطة. لا دمج إلى `main`، ولا Production، ولا نشر أو Promote أو تكلفة.

**حالة الدفعة الحالية:** جوكر وميمو وعين حورس والخدمات الخلفية وإدارة المشاريع ما زالوا تحت التحقق. لا تُرفع أعداد الاعتماد حتى يحقق كل وكيل 10/10 على مساره الفعلي، مع دليل مرئي ومراجعة مستقلة.

---

# Joker AI — Development Status

Branch: `feature/joker-full-upgrade`
Latest CI-tested source commit: `0df6884af72b1d6ab856936b256bad32cb59c1a6` (server API tests 89/89, mobile browser smoke, independent cloud-memory E2E, and live chat/cloud-memory E2E passed; live Preview received a Groq reply)
This is a working checklist, not a claim that any unverified feature is complete.

> **Verification update — 2026-12-25, commit `0df6884af72b1d6ab856936b256bad32cb59c1a6`:** Server API suite passed **89/89** (run `51863497742`), including the generated-game no-network CSP regression test. Mobile browser smoke passed (run `51863497744`): studio page/navigation checks, Mimo rig rendering and capture succeeded; artifact `joker-mobile-walkthrough` (`17878603895`). Independent cloud-memory E2E passed (run `51863497754`). Live chat/cloud-memory E2E passed (run `51863497830`): Preview health, anonymous Supabase sign-in, non-empty Groq reply, cloud save/restore after clearing local conversation cache, cleanup/sign-out, and zero uncaught browser errors. **Preview identity caveat:** the live test exercised the configured Vercel Preview URL, but its deployed source SHA was not established, so it does not prove that this exact commit is deployed. No Production or `main` changes were made; no new deployment was requested.


> **Verification update — 2026-12-25, commit `871e4338005f57db99e655e29268c47a533004ee`:** Server API suite passed **88/88** (run `51852342134`); independent cloud-memory E2E passed (run `51852342117`); mobile browser smoke passed (run `51852342126`). The mobile workflow additionally exercised Joker Store seller product editing, seller fulfillment status updates, and buyer shipment tracking using a mocked Supabase bridge; this verifies the UI flow, not the real database migration. It also verified generated app/game fixtures, local saves/exports, and Mimo's 11 embedded layers, 12 states, animation cycle and reset; the canvas rendered 742,615 visible pixels. Screenshot/video artifact: `joker-mobile-walkthrough` (artifact `17873633346`). Live chat reached same-origin health and anonymous Supabase sign-in, then received Groq HTTP 429 (retry-after 864 seconds); no live assistant reply was received. No Gemini fallback key was configured. No deployment, `main`, or Production changes were made.


> **Verification update — 2026-12-25, commit `fb6e6ea42f7a42a3ba17f4587481cbf4d2af5d80`:** Server API tests passed (run `51828131265`), independent cloud-memory E2E passed (run `51828131182`), and mobile browser smoke passed (run `51828131154`). The browser workflow verified discovery Arabic status labels, app/game specification handoffs, app prototype save/export, and a deterministic Game Studio fixture through initial runtime probe, interaction, local save/reopen, and HTML export. This fixture does **not** prove arbitrary AI-generated games are production-ready. Live chat E2E reached same-origin health and anonymous Supabase sign-in, then received Groq HTTP 429 with a retry-after value; it did not receive a live assistant reply. Vercel's environment inventory previously showed no Gemini key, so fallback could not be verified in the live environment. A new unit test covers Groq-429-to-Gemini fallback when a Gemini key is configured. No deployment, `main`, or Production changes were made.

> **Verification update — 2026-12-25:** Commit `69bdc0a745745d05ca2a55422f5d5227ce610b5c` passed four GitHub Actions workflows: server API tests (run `51827339976`), independent cloud-memory E2E (run `51827339953`), live chat + cloud-memory E2E (run `51827339973`), and mobile browser smoke (run `51827339922`). The live browser run logged successful same-origin health, anonymous Supabase sign-in, a non-empty Groq reply, UI cloud save, restore after clearing local conversation storage, isolated test-record cleanup/sign-out, and zero uncaught browser errors. The independent cloud test separately logged `anonymousSignIn`, `saved`, `restored`, `cleanup`, and `signedOut` as true. **Important scope:** these browser workflows target the configured Vercel Preview URL; the deployed Preview's source SHA was not established by this run, so this does not prove that commit `69bdc0a745745d05ca2a55422f5d5227ce610b5c` itself is deployed. No deployment or Production change was made.


## Current modules and next acceptance gates

| Module | Current implementation observed | Remaining acceptance gates | Status |
|---|---|---|---|
| Joker Skills Router | Local intent routing for defensive security, software engineering, game design, UI/UX, research, and general prompts; adds task guidance without claiming separate agents | More intent coverage and conflict-resolution tests as new skills are added | Implemented and CI-tested |
| Joker Discovery Lab | Local opportunity register with weighted prioritization, evidence labels, source-link validation, review workflow, and handoff to Program/Game Studio | Same-origin `/api/discovery-search` queries public Hacker News Algolia and Stack Exchange APIs; local similarity analysis groups repeated problem descriptions and labels source evidence without claiming market proof. Generate structured app/game prototype specs with user problem, audience, MVP features, usage flow, acceptance criteria, test plan, evidence caveat, and explicit handoff to the existing studios. Mobile browser smoke verifies app/game spec previews and both studio handoffs; server API and live chat/cloud-memory E2E also pass. Validate live provider availability, rate limits, multi-source evidence quality, clustering quality, and actual generated prototypes before calling discovery autonomous | Prototype-spec builder implemented and CI-tested |
| Joker local memory | Explicit-consent, device-local memory with save/list/search/ask commands, ranked recall, bounded storage, deduplication, deletion API, and graceful storage-failure handling | Current Preview deployment and real-device acceptance; cloud sync is intentionally not enabled for memory | Implemented and CI-tested |
| Chat and API security | Browser chat history/settings; same-origin root `/api/chat` and `/api/health`; up to nine Groq keys with Gemini fallback/key pool; server-owned persona allowlist; automated tests for both root and server handlers | Confirm the tested Preview's deployed source SHA; repeat provider/rate-limit checks after a Preview built from this branch is available | CI and configured-Preview E2E passed; deployment identity still unverified |
| Image Studio | Local image adjustments and export; AI SVG illustration; Runway `nano_banana_3` text-to-image and reference-image editing with server-side task polling, PNG output up to the model's 2K profile; requires verified Supabase sign-in | Add `RUNWAYML_API_SECRET` to Vercel; verify a real paid/credited generation, reference edits, and mobile download | Blocked on provider key |
| Cyber Lab | Defensive local tools: secure password generation, heuristic strength meter, SHA-256, URL-structure warnings, Base64, authorized-site checklist, and a real same-origin security-header audit; global baseline response headers configured in `vercel.json` | Add a controlled, authenticated audit service for domains the user owns; current tools intentionally do not perform remote scanning or exploitation | In progress |
| App creator | Prompt-driven HTML app generation; isolated iframe preview; retries and app/game smoke tests; local project save/reopen/HTML export (10 projects, 1.2 MB cap); dedicated website, dashboard, business-system, portfolio, chat, and store project profiles; home module launcher | Browser-test persistence and export; test representative outputs on mobile/desktop; strengthen generated-code safety and size limits | Partial |
| Game creator | Prompt-driven HTML game generation; genre and camera choices; game smoke test for runtime errors and input response; local save/reopen/export shared with app creator | Test genres and touch controls across devices; verify scoring/collision/win-loss/restart; reject non-playable outputs | Partial |
| Game Studio | Replaced the forced driving demo with an AI game-production workspace: user-defined idea, genre, camera, scale, visual direction, feature selection, sandboxed HTML preview, initial runtime probe, local project save/open, and HTML export | Verify generated games across representative genres, validate full play loops/controls/progression, improve output size beyond the chat response cap, and run mobile browser acceptance | In progress |
| Store | Multi-seller catalog, seller product management, cart sync, atomic server-priced checkout, search/sort/favorites, buyer order history, and a seller fulfillment dashboard with per-item status updates | Run `supabase/store-seller-orders-migration.sql` after the storefront migration; verify seller/customer isolation and stock races on the real Supabase project; connect a payment provider (checkout currently records orders only) | Partial — migration and live DB checks pending |
| Video Studio | Local video preview, trim controls, title overlay, format selection, WebM export, 500 MB input cap, and startup-failure cleanup. Media Studio now supports Runway Seedance 2.5 text-to-video and image-to-video, 4K ratios, audio, task polling, verified Supabase sessions, plus AI storyboards | Add `RUNWAYML_API_SECRET` to Vercel; verify real generation/4K output/audio and mobile download | Blocked on provider key |
| Mimo | Embedded layered 2D rig with 11 WebP layers, independent arm/leg/eye rendering, blinking and emotion effects; 12 state controls and descriptions | Validate on a physical low-end Android device and refine motion/art quality; the mobile CI smoke has verified canvas rendering, all 12 states, auto-cycle and reset, but is not a physical-device test | Mobile browser smoke passed; device acceptance pending |
## Deployment and provider blockers
- Vercel rejected the Preview deployment request with HTTP 402: the team's free daily deployment quota is over 100 deployments; the API advised retrying after 24 hours. No Preview was created by this batch, and Production was not touched.
- Vercel environment inventory currently contains only `GROQ_API_KEY` across Development/Preview/Production. No `RUNWAYML_API_SECRET` or `RUNWAY_API_KEY` is configured. The Runway endpoint is implemented and mock-tested, but live image/video generation remains blocked until the key is supplied securely through Vercel Environment Variables. The media page also requires the user to configure Supabase in Joker settings and sign in; the API verifies the session before starting any paid task.

## Latest development changes

- Game Studio preview hardening: generated game HTML is injected with a restrictive Content Security Policy that blocks network connections, external resources, form submissions, frames, and object embeds while retaining inline game scripts/styles and local data/blob media. Meta refresh redirects are rejected. A frontend regression test exercises the policy and rejection paths; this protects the sandbox preview, not exported HTML opened outside Joker.

- Added `buildPrototypeSpec` to `joker-discovery.js`: turns each discovery into a reviewable app/game brief with MVP features, usage flow, acceptance criteria, test plan, evidence caveat, and privacy/safety boundaries. Discovery Lab previews the brief before handing it to the existing studios. This is a specification, not a completed or approved product; app/game specification previews and both studio handoffs pass the mobile browser smoke test.
- Added recurring-problem analysis to `joker-discovery.js`: normalized Arabic/English tokens, bounded Jaccard-style similarity, deterministic grouping, average priority and source counts. Discovery Lab now displays repeated-problem clusters with an explicit warning that local repetition is not proof of market demand. Unit and mobile UI tests passed on commit `d14d4d72e93e3551861fc68d374c497a0af14de7`; the prototype-spec builder and both studio handoffs passed mobile browser smoke on `e744216f8a2082486f6dfb3717ac1c4aeace5f94`.
- Added `discovery-lab.html` and `joker-discovery.js`: locally stored invention opportunities, transparent weighted scoring (impact 25%, frequency 20%, urgency 15%, feasibility 25%, novelty 15%), explicit hypothesis-vs-sources-added labels, HTTP(S)-only evidence links, and controlled candidate → research → prototype → review → approved workflow. Opportunities can prefill the existing Program Studio or Game Studio. This is a research workflow foundation, not autonomous web crawling; public-source search integration and generated-prototype acceptance remain open.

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


## Supabase development verification — 2026-12-28

- Applied development-only migrations to project ref `rkhyfpbmqjtoplomsmgt`: base Joker schema, digital store, restricted auth-trigger execution, checkout function hardening, explicit table grants, private checkout RPC, optimized RLS policies, seller fulfillment, and pinned auth-trigger search path. No Production project was modified.
- Created two temporary Auth identities inside isolated SQL tests, then removed them. Verified insert/read/delete for products, app records, and digital apps; a second identity could not read or delete the first identity's rows. Final cleanup query found zero leftover test identities.
- Verified a buyer can place an atomic order and read their own order items; a buyer cannot see the seller dashboard or change fulfillment status; the seller can see only their own sale and update only `fulfillment_status`.
- Checkout and seller-order SECURITY DEFINER implementations now live in the unexposed `private` schema with empty search paths and authenticated-only execute grants. Public RPC wrappers are SECURITY INVOKER. The auth trigger function also has an empty search path and cannot be invoked directly by anon/authenticated roles.
- Latest Supabase issue scan: zero security, performance, or health warnings; all three checks completed.
- Added `supabase/development-access-hardening.sql` and `supabase/tests/two-user-rls.sql`; hardened `supabase/store-seller-orders-migration.sql` to match the live development policies and function boundaries.
- Latest development branch commit: `745a3f0ff5a730d6bf0e98d3f1845b8ac2736a68`. GitHub Actions for this SHA were queued/pending at the time of this update; no CI success is claimed yet. No Preview deployment, Production change, or merge was performed.


## تحديث التنفيذ والتحقق — 2026-12-29

### المواصفات والكتب والوكلاء
- أُضيفت أحدث مواصفات المستخدم كاملة إلى `PROJECT-REQUIREMENTS-AR.md`. هذه المواصفات تتقدم على أي تعليمات أقدم متعارضة، خصوصًا تثبيت صور ميمو وجوكر دون أي حركة.
- أُنشئ `BOOKS-INVENTORY.md` من شجرة الملفات والفهارس الفعلية: 202 كتابًا كاملًا و202 ملخصًا. الموجود هو 001–165 و174–210؛ المفقود 166–173. لا توجد ملفات معتمدة لهذه الأرقام ولا يجوز اختلاقها.
- فحص العقل الحالي: `joker-skills.js` فيه 5 قواعد مهارية، و`joker-learning.js` فيه 7 مجالات منهجية، و`joker-brain-router.js` يختار بين السحابة والمحلي. هذا لا يساوي 13 وكيلًا مستقلًا؛ مطلب الوكلاء الـ13 ما زال غير منفذ/غير مثبت. لم يتم ربط الكتب بوكلاء جدد قبل عرض الجرد.
- جرد الصور: الملف الأصلي المثبت هو `mimo-original-transparent.webp`. لا يوجد في شجرة الفرع ملف مستقل لصورة Joker الأصلية الكاملة، ولا دليل على ملف ثانٍ معتمد. لذلك لم تُخترع صورة بديلة ولم يُدّعَ تنفيذ عرض الشخصيتين معًا في كل الأقسام.

### إصلاحات فعلية
- عدّلنا تعليمات بناء اللعبة لتشترط حلقة لعب واضحة، وثلاث مراحل/مهام متدرجة، وأزرار لمس كبيرة، وPointer Events، وحفظ تقدم، وإيقاف/استئناف عند إخفاء الصفحة، ودعم لوحة المفاتيح.
- أصلحنا نص تحويل طلبات الإنشاء من Mimo إلى Joker، وعلامة الموافقة الصريحة قبل البناء.
- صححنا اختبار مسار صانع التصميمات ليطابق قائمة السماح الفعلية في `home.html`.
- حدّثنا اختبارات المتجر لتطابق البنية الرقمية الحالية: المخطط الأساسي لا يعرّف API لسلة مادية، واختبار الـlegacy migration منفصل، وسياسة البائع تستخدم دالة داخل `private` مع حصر النتائج في منتجات مالك الجلسة.
- أزلنا مولّد التطبيقات/الألعاب المحلي الذي كان يعيد نماذج عامة صغيرة. عند عدم توفر مولّد متصل، العقل المحلي يرفض البناء بوضوح بدل تقديم نموذج على أنه تطبيق أو لعبة كاملة. صانع الألعاب يرفض ردود البناء المحلي غير المكتملة.
- أضفنا اختبارًا يثبت رفض مولّد النماذج المحلية الصغيرة.

### نتائج CI المسجلة
- على commit `b4895b6af9da804d624cb8a070616edf593fe84f`: نجحت اختبارات العقل المحلي، وMCP، ومحادثة الشات الحية، والذاكرة السحابية، وفحص الصور والرؤية، واختبارات الخادم الكاملة. كانت اختبارات API المستقلة وفحص المتصفح ما تزال قيد التشغيل عند آخر قراءة.
- على commit `4863dd4764537628d0ab45bd6ad8ff195af18a26`: نجحت اختبارات العقل المحلي، وMCP، وفحص الرؤية واختبارات الخادم الكاملة. كانت اختبارات API المستقلة، واختبارات المتصفح، وE2E للمحادثة والذاكرة قيد التشغيل عند آخر قراءة.
- فشل Release Rehearsal بسبب إعداد فعلي في Supabase: `anonymous_provider_disabled` وHTTP 422 (`Anonymous sign-ins are disabled`). لم يتم تغيير إعدادات Auth أو الأسرار عن بُعد دون موافقة منفصلة؛ هذا يمنع اعتماد اختبار التخزين الحي حتى إعادة تفعيل Anonymous Sign-In في مشروع التطوير.
- لا توجد معاينة Vercel جديدة، ولا نشر، ولا تغيير Production، ولا دمج إلى `main`.

### الحالة الحالية والبوابات المتبقية
- آخر commit وقت هذا التحديث: `4863dd4764537628d0ab45bd6ad8ff195af18a26` على `feature/joker-full-upgrade`.
- لا تزال مواصفات التطبيق الكامل أوسع من التغييرات المنفذة؛ لا تعتبر الشات أو الاستوديوهات أو المتجر أو الحسابات مكتملة لمجرد نجاح اختبارات وحدات أو بناء.
- يجب استكمال فحص المتصفح ونتائج اختبارات API، وإعادة اختبار التخزين بعد معالجة إعداد Anonymous Sign-In.
- لا يبدأ ربط الكتب بالوكلاء الـ13 قبل عرض `BOOKS-INVENTORY.md` ومراجعة الجرد، ولا يُستكمل عرض ميمو وجوكر جنبًا إلى جنب قبل توفير أصل Joker الكامل المعتمد.
