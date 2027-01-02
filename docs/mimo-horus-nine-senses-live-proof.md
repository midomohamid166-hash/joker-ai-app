# Mimo and Horus — nine-sense live-proof preparation

This is a preflight contract and live test plan only. It does not assert that either agent has passed a live test. The official count stays **73/250** until Joker's nine live proofs and independent review are complete; only then can Mimo's nine be reviewed, followed by Horus's nine.

## Shared evidence rules

- Run each action in the normal deployed app path, on the exact Preview commit being reviewed.
- Capture commit SHA, device/browser, viewport, action, expected result, observed result, and a screen recording or screenshot.
- Never put message contents, microphone audio, image bytes, tokens, cookies, or secret values in telemetry or evidence.
- CI verifies source wiring and anti-false-positive contracts only. It is not live proof.
- A telemetry event, DOM marker, static assertion, synthetic browser event, mocked response, or simulated success cannot pass a sense or change the official count.
- A sense remains `planned_not_tested` until its real in-app test passes and an independent reviewer accepts the evidence.

## Mimo — nine planned proof tracks

The current Mimo page is a single flattened image; `mimo-rig.js` explicitly describes itself as static-only and freezes motion. The state controller changes labels/states, not facial pixels. The static-presentation check (الثبات) is already counted in the existing 73; this batch prepares the other nine. Do not claim an articulated rig, generated facial expression, or actual speech output from those state changes.

1. **التعبير — state-to-expression contract**
   - Action: trigger loading, thinking, reply, success, and error through the normal chat request.
   - Pass: the intended state label is rendered in the real Mimo UI and returns to idle as specified. This proves state mapping only, not a changed face.
   - Capture: visible state label alongside the unchanged artwork.
2. **الصوت — audio capability boundary**
   - Current status: no Mimo audio-output implementation is established by the current page/controller.
   - Pass: not eligible until a real audio output path is implemented; a state label or browser event is not speech.
   - Capture when implemented: actual playback in the app, playback completion, and a sanitized audio-session result; no raw audio.
3. **السلامة — safe state fallback**
   - Action: exercise each supported state and submit an unknown state through the real state setter.
   - Pass: known states are retained and unknown states fall back to idle without breaking chat.
   - Capture: visible state label before/after the invalid state request.
4. **اللمس — user interaction**
   - Action: tap the actual Mimo visibility/touch control in chat.
   - Pass: the intended control action occurs once and the visible state changes accordingly; telemetry alone is insufficient.
   - Capture: before/after UI and the user action.
5. **المشهد — visual scene**
   - Action: open the actual Mimo page and chat character stage.
   - Pass: the intended source artwork loads and is visibly contained in its real scene without broken-image state.
   - Capture: both real app locations and image-load state.
6. **المكان — responsive placement**
   - Action: open the normal Mimo page at narrow and wide mobile viewport sizes and rotate the device.
   - Pass: artwork remains visible, contained, and not clipped or horizontally overflowing.
   - Capture: viewport dimensions and artwork bounds.
7. **الحالة — request lifecycle**
   - Action: send a chat request, observe thinking/reply; repeat with a failing request and a newer request.
   - Pass: state transitions follow the active request only; stale completions do not overwrite newer state; unknown visual state falls back safely.
   - Capture: the real chat sequence and visible state labels.
8. **الذاكرة — persistence boundary**
   - Current status: the Mimo controller keeps state in memory and resets to idle; no durable Mimo-state persistence is established.
   - Pass: not eligible as persistence until a real supported save/restore path exists. A page reload returning to idle is not memory success.
   - Capture when implemented: save, reload, restore, and compare a non-sensitive test state.
9. **التوقيت — state timing**
   - Action: run a normal reply with short and long text and an error response.
   - Pass: measured elapsed duration is nonnegative, state holds obey configured bounds, and the timer settles to the expected next state.
   - Capture: visible state sequence plus sanitized elapsed durations.

## Horus — nine planned proof tracks

The nine unverified tracks exclude the already-counted dashboard-rendering sense. The approval gate is still documented as a global safety rule; the employee-task ledger is included as the ninth pending track.

1. **الأخطاء — incident handling**
   - Action: use a controlled, non-production test condition that produces a known application/HTTP error.
   - Pass: the real Horus incident panel records the matching type/status/code/time without exposing request bodies or secrets.
   - Capture: error condition and matching sanitized incident row.
2. **الشبكة والمزود — service health**
   - Action: use the real app health check and safe provider-status control.
   - Pass: the displayed status matches the actual HTTP result; failure states remain visible rather than becoming a false green.
   - Capture: request result and corresponding Horus status.
3. **الهوية — session identity**
   - Action: open the app with the intended test session and inspect the identity shown by the real app.
   - Pass: the displayed identity matches the active session without exposing credentials or private identifiers.
   - Capture: redacted session label and active app session.
4. **التوجيه — route awareness**
   - Action: navigate between the actual chat and Horus routes, then return.
   - Pass: the route shown in the Horus route evidence matches the current app route.
   - Capture: both screens and sanitized route value.
5. **الواجهة — dashboard rendering**
   - Action: open the real Horus page on mobile and render the agent/sense dashboard.
   - Pass: live DOM shows 25 agents and 250 channels, and the dashboard panel is visible at the tested viewport.
   - Capture: complete dashboard and viewport.
6. **الخصوصية — data minimization**
   - Action: submit a unique harmless marker phrase in a test chat, then inspect Horus incidents and evidence displays.
   - Pass: the phrase, message body, image/audio payloads, tokens, and cookies do not appear in logs or evidence.
   - Capture: redacted search/result showing absence of the marker.
7. **المفاتيح — secret-safe status**
   - Action: run the safe provider-key availability check.
   - Pass: only configured/missing status is displayed; no key value, prefix, suffix, or secret-derived string appears.
   - Capture: status panel with all secret values redacted.
8. **النشر — deployed revision**
   - Action: load the app's real `/api/health` endpoint and compare its `commitSha` with the intended Preview commit.
   - Pass: a valid SHA is returned and exactly matches the deployed commit under review.
   - Capture: health response with SHA and app page; no secrets.
9. **الموظفين — task ledger**
   - Action: start and complete a permitted local workbench task, then open Horus's task ledger.
   - Pass: the ledger shows the actual task transition and timestamps; a displayed task is not treated as accepted work evidence.
   - Capture: task lifecycle rows and corresponding workbench result.

## Already-counted baseline senses

- Mimo **الثبات** and Horus **الواجهة** are already marked verified in the existing registry and are included in the current 73. Their stronger evidence can improve classification but cannot add another count.
- The nine pending tracks per agent are the other nine planned senses. The baseline senses are not re-counted.

## Acceptance sequence

1. Finish Joker's nine live tests and independent review first (73 → 82 only after acceptance).
2. Run Mimo's nine live tests; unsupported audio and persistence tracks remain blocked until implemented and cannot pass by telemetry (82 → 91 only after all nine are genuinely eligible and accepted).
3. Run Horus's nine live tests and independent review (91 → 100 only after acceptance).
4. Until each stage is accepted, retain the previous official count. CI never advances the count.


Registry definitions are synchronized with these acceptance boundaries; CI asserts that unsupported Mimo audio and durable memory are not represented as implemented capabilities.
