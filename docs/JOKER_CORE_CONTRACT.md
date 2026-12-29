# Joker central orchestration contract

Joker is the sole central manager and brain. Mimo and all other agents act only on Joker's assignments. No agent or section independently answers the user or executes actions outside that assignment.

## Required execution flow
1. Route user requests and agent tasks through the central Joker orchestrator.
2. Load relevant conversation memory and state before calling /api/chat.
3. Joker selects the provider and delegates bounded tasks to agents.
4. Agents return results to Joker; Joker controls the final response and authorized actions.
5. Persist conversation state and memory for subsequent requests.
6. On central or provider failure, use the server's configured provider fallback; if all fail, show a connection error. Never fabricate a local Mimo response, claim Joker is connected when it is not, or suggest opening the paused studio.

## Acceptance gate
No new features or section completion until the core passes one end-to-end scenario on a single pinned deployed commit: remember a fact in the next message, restore the conversation after reopening locally and in the test account cloud, Mimo responds through Joker, and provider fallback succeeds under simulated failure. Verify the deployed commit before each test; stop on mismatch. Do not expose secret values.
