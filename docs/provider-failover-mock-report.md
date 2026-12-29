# Provider failover — mock test

Source: api/chat.js at e676509c8bb5bc81c9cae54808605558b154dc2a. Executed the extracted handler and provider helpers with mocked fetch, fake keys, stubbed validation and timeout; not a deployed E2E test.

| Scenario | Observed calls | HTTP | Result |
|---|---|---|---|
| Groq succeeds | Groq | 200 | Groq |
| Groq fails | Groq → Gemini | 200 | Gemini |
| Groq and Gemini fail | Groq → Gemini → OpenRouter | 200 | OpenRouter |
| All fail | Groq → Gemini → OpenRouter | 503 | GROQ_UNAVAILABLE; no reply field |

Failures simulated HTTP 503; successful responses used mock payloads. No real keys or network requests used. The handler returned no local reply in the all-fail case. UI/Mimo rendering and full deployed flow remain unverified.

OPEN BLOCKER: real-key validity, provider assignment, duplicates and usage have not been verified. Mock tests do not establish these properties. No keys were read, created, moved or deleted. Do not merge until required end-to-end checks pass.
