# Joker — Nine senses live-proof checklist

This checklist is for the first deployed Preview of the approved feature-branch commit. It is a test plan, not evidence of completion. Do not change registry status, official count, or evidence until the real in-app test succeeds and an independent review accepts the evidence.

## Preconditions and evidence capture

- Open the deployed Joker app on the normal chat route, signed into the intended test session.
- Capture the deployed commit SHA, device/browser, viewport dimensions, and the app screen during each test.
- Keep user content, microphone audio, image payloads, tokens, and secrets out of logs and screenshots.
- For each sense, record the exact action, observed app response, expected result, actual result, and screenshot/video or sanitized runtime trace.
- A CI pass validates wiring/contracts only. It is not a live proof and cannot increase 73/250.

## Nine planned senses

1. **العين — visual**
   - Action: attach a known test image in the chat composer and send a question whose answer depends on a visible detail.
   - Expected: the image is decoded/prepared, included in the request, and the cloud reply identifies the known visual detail correctly.
   - Capture: attached-image preview and resulting assistant answer; no image bytes in logs.
   - Runtime sources: `joker.image.prepared`, `joker.vision.cloud_reply`.

2. **الودن — audio**
   - Action: grant microphone permission, speak a fixed short Arabic sentence, then stop recording.
   - Expected: a live microphone audio track is obtained, speech recognition returns the expected sentence, and all microphone tracks are released after stop.
   - Capture: permission state, recognized text, and released-track state; never record raw audio.
   - Runtime sources: `joker.microphone.capture.start`, `joker.speech.recognition`, `joker.microphone.capture.stop`.

3. **اللمس والتفاعل — interaction**
   - Action: physically tap Send in the real chat composer with a nonempty test prompt.
   - Expected: only a trusted user click is accepted, the normal submit path runs once, and the message appears in the active conversation.
   - Capture: composer before/after and one sanitized interaction trace.
   - Runtime source: `joker.chat.send.button`.

4. **المكان — spatial**
   - Action: open the chat route and resize the viewport or rotate the device; navigate away and return to chat.
   - Expected: the real composer remains mounted and its measured bounds are inside the viewport.
   - Capture: route and composer bounds at each viewport size.
   - Runtime source: `joker.layout.composer.position`.

5. **الحركة — motion**
   - Action: perform a deliberate pointer/finger drag over the composer area exceeding the configured 8-pixel threshold.
   - Expected: the app records a displacement observation for the real pointer gesture, without retaining coordinates or typed content.
   - Capture: screen recording of the gesture and sanitized displacement trace.
   - Runtime source: `joker.composer.pointer.travel`.

6. **التوازن والفيزياء — layout balance**
   - Action: test the chat composer on narrow and wide viewport sizes, including a mobile rotation.
   - Expected: the composer stays within the viewport and the document has no horizontal overflow.
   - Capture: viewport and composer bounds plus overflow result for each size.
   - Runtime source: `joker.layout.horizontal.overflow`.
   - Scope note: this is explicitly a chat-layout balance check, not a game collision/physics-engine test.

7. **الكلام واللغة — language**
   - Action: submit a clear Arabic request with a known expected response requirement.
   - Expected: Joker receives a nonempty assistant reply in the normal chat flow.
   - Capture: prompt category (not private text) and assistant reply screen.
   - Runtime source: `joker.reply.received`.

8. **الوقت والإيقاع — timing**
   - Action: send a normal prompt to the deployed chat service.
   - Expected: elapsed request/reply time is measured from the actual request start and is nonnegative.
   - Capture: sanitized duration and matching completed reply.
   - Runtime source: `joker.reply.duration`.

9. **الجودة — quality**
   - Action: submit a prompt that should produce a nonempty cloud response.
   - Expected: response validation confirms a nonempty reply from a cloud provider; local fallback or provider error must not be counted as success.
   - Capture: provider label, validation result, and reply screen; never capture credentials.
   - Runtime source: `joker.reply.validation`.

## Counting and approval gate

- The already-counted **الذاكرة** sense remains within the official 73 and is not one of these nine new planned senses.
- All nine above must remain `planned_not_tested` until each live test passes and an independent reviewer accepts its evidence.
- Telemetry, static marker checks, simulated events, and CI are not independent proof.
- A stronger test for an already-counted sense changes its evidence classification only; it does not increase the count.
- Each newly accepted sense adds one to the count. Until approval, the official count remains **73/250**.
