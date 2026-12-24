# Joker AI Server v2

Standalone Vercel serverless API. Set this folder as the Vercel project's Root Directory.

## Environment variables
- `OPENAI_API_KEY` (required; add in Vercel Project Settings, never commit it)
- `OPENAI_MODEL` (optional; defaults to `gpt-4o-mini`)

## Endpoints
- `GET /api/health` — health check
- `POST /api/chat` — accepts `{"message":"..." }` or `{"messages":[{"role":"user","content":"..."}]}`

Chat response: `{"ok":true,"reply":"...","response":"..."}`
