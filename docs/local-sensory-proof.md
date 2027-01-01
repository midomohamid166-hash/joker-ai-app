# Joker local sensory proof (no mocks / no live keys)

Fail-closed local acceptance runner. It does not substitute browser API availability, mock providers, placeholder text, or fabricated evidence for a real capability.

## Requirements
- Node.js 20+, Playwright: \`npm install --no-save playwright\`; \`npx playwright install chromium\`.
- Run the real Joker app locally at \`http://127.0.0.1:8765\`; override with \`JOKER_LOCAL_URL\` if needed.
- Ollama listening on loopback only with local models already downloaded. Set \`JOKER_VISION_MODEL\` and \`JOKER_TEXT_MODEL\`. No cloud fallback; requests go only to \`127.0.0.1:11434\`.
- whisper.cpp installed locally. Set \`WHISPER_CLI\` (optional, defaults to \`whisper-cli\`) and \`WHISPER_MODEL\`.
- Real image at \`tests/fixtures/sensory/eye-sample.png\`; real Arabic speech WAV at \`tests/fixtures/sensory/ear-sample.wav\`.

## Run
\`node scripts/local-sensory-proof.cjs\`

Evidence is saved under \`test-results/joker-local-sensory/\`. Missing assets/models/services or failed checks are BLOCKED, never PASS. Exit 0 means all ten checks and independent audit passed; exit 2 means one or more checks were blocked.

## Scope and limitations
- Eye: local vision model processes actual PNG bytes.
- Ear: local whisper.cpp transcribes actual WAV.
- Touch: Playwright interacts with the actual chat composer.
- Place: actual app route and page position are recorded.
- Motion: pointer drag is executed in the actual app; this does not prove camera/body tracking.
- Physics: numeric collision/rebound is tested; this does not prove integration with the production game engine.
- Memory: disk persistence is restored by a separate Node process.
- Language: local model generates an Arabic answer.
- Timing: monotonic timer measures real computation.
- Quality: separate process reopens report and verifies statuses and SHA-256 hashes.

This is a local proof harness, not proof that every capability is integrated into Joker's production runtime. Do not update the official 73/250 registry based on this harness alone. Each capability must also be evidenced in its natural in-app path and independently accepted.
