# Joker AI Server v2

Standalone Vercel serverless API. Set this folder as the Vercel project's Root Directory.

## Environment variables

Configure secrets in Vercel Project Settings; never commit or paste secret values into source control.

- `GROQ_API_KEY` (or `GROQ_API_KEY_1` through `GROQ_API_KEY_8`) — primary chat provider.
- `GROQ_MODEL` (optional; defaults to `openai/gpt-oss-120b`).
- `GEMINI_API_KEY` (or `GEMINI_API_KEY_1` through `GEMINI_API_KEY_8`) — fallback provider.
- `GEMINI_MODEL` (optional; defaults to `gemini-2.0-flash`).
- `ALLOWED_ORIGIN` (optional) — one additional exact HTTPS frontend origin allowed by CORS.

## Endpoints

- `GET /api/health` — returns server health.
- `POST /api/chat` — accepts `{"message":"..."}` or `{"messages":[{"role":"user","content":"..."}]}`. User messages may include an optional PNG/JPEG/WebP base64 data URL in `image`; up to three images and 5 MB combined are accepted.

A successful chat response contains `reply`, `message`, `provider`, and `model`. If no configured provider key works, the API returns an error; it does not fabricate a reply.
