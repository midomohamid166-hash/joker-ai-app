# Joker local sensory proof (no mocks / no live keys)

Fail-closed local diagnostic harness. It does not substitute browser API availability, mock providers, placeholder text, or fabricated evidence for a real capability. Its PASS/PARTIAL/BLOCKED results describe only the checks listed below; they do not establish integration into Joker.

## Requirements
- Node.js 20+, Playwright: \`npm install --no-save playwright\`; \`npx playwright install chromium\`.
- Run the real Joker app locally at \`http://127.0.0.1:8765\`; override with \`JOKER_LOCAL_URL\` if needed.
- Ollama listening on loopback only with local models already downloaded. Set \`JOKER_VISION_MODEL\` and \`JOKER_TEXT_MODEL\`. No cloud fallback; requests go only to \`127.0.0.1:11434\`.
- whisper.cpp installed locally. Set \`WHISPER_CLI\` (optional, defaults to \`whisper-cli\`) and \`WHISPER_MODEL\`.
- Real image at \`tests/fixtures/sensory/eye-sample.png\`; real Arabic speech WAV at \`tests/fixtures/sensory/ear-sample.wav\`.

## Run
\`node scripts/local-sensory-proof.cjs\`

Evidence is saved under \`test-results/joker-local-sensory/\`. Missing assets/models/services or failed checks are BLOCKED, never PASS. Exit 0 means the diagnostic harness completed with every check PASS; exit 2 means at least one check was not PASS. The report sets `integrationProof:false`, so this harness alone can never approve the agent.

## Scope and limitations
- Eye: local vision model processes a bundled synthetic image fixture; this does not prove image understanding through Joker's actual upload/request path.
- Ear: local whisper.cpp transcribes a standalone WAV; this does not prove live microphone-to-Joker integration.
- Touch: Playwright fills the actual chat composer; this does not prove the sensory event triggers Joker's intended action.
- Place: an app route and page position are recorded; this does not prove geolocation or semantic place awareness.
- Motion: pointer events are observed on the composer; this does not prove character movement or motion tracking.
- Physics: a standalone numeric collision/rebound is tested; this does not prove integration with the game engine.
- Memory: a standalone file is restored by another Node process; this does not prove Joker conversation-memory integration.
- Language: a local model generates Arabic outside Joker's live request/response pipeline.
- Timing: a monotonic timer measures a benchmark; this does not prove Joker event timing or rhythm.
- Quality: a separate process verifies report structure and artifact hashes; this is not an independent in-app quality acceptance.

This is a local proof harness, not proof that every capability is integrated into Joker's production runtime. Do not update the official 73/250 registry based on this harness alone. Each capability must also be evidenced in its natural in-app path and independently accepted.
