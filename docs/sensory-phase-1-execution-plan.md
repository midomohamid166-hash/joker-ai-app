# Phase 1 — 50-sense execution plan

**Status:** prepared only; not started and not approved.  
**Official baseline:** 73/250.  
**Branch:** `batch/joker-matrix-five-groups`.  
**Manifest:** `evidence/sensory-phase-1-manifest.json`.

## Entry gate

Do not start Phase 1 until the current 27-sense batch has:
1. A single exact tested commit SHA shared by the tests, registry, and evidence report.
2. Functional evidence for every candidate through its normal application path; fixture-only and static checks remain supporting evidence, not approval.
3. Independent review recorded for each sense.
4. A reconciled registry and evidence report, with no count change until all gates pass.

## Parallel allocation

Run five independent groups in parallel (maximum concurrency: 5), ten senses per agent:

1. Backend services — network, requests, responses, authentication, sessions, service rules, errors, performance, memory, data integrity.
2. Project management — task reading, priorities, time estimates, progress, assignment, risk detection, dependencies, memory, coordination, quality measurement.
3. Library and knowledge — file reading, content understanding, search, indexing, source linking, retrieval, knowledge memory, source verification, privacy, answer quality.
4. Quality testing — defect vision, requirements, interaction, paths, error detection, performance, compatibility, regression, evidence documentation, quality approval.
5. Project security — threat detection, permissions, input validation, secret protection, network monitoring, tamper detection, change auditing, incident response, privacy, security verification.

The exact per-sense source, action, and proof test are in the manifest, copied from the current registry.

## Evidence record required per sense

- Exact tested commit SHA.
- Real environment (local app / browser / device / Preview) and device/viewport where applicable.
- Actual user action through the normal product path.
- Expected result and observed result, with a reproducible assertion.
- Screenshot/video or sanitized machine-readable artifact reference where useful.
- Failure/negative-path result and cleanup evidence where applicable.
- Independent reviewer identity, review result, and timestamp.

Do not store message contents, audio/image payloads, credentials, tokens, cookies, or private user data in evidence.

## Reusable test/evidence rules

- Prefer existing product functions and test helpers; add only missing assertions.
- Reuse one parameterized runner for each agent's ten senses, but keep ten separately named results and evidence records.
- Use real local services with isolated test data for deterministic backend/database behavior; do not substitute mocked success for a real integration.
- Browser tests must exercise the actual UI and normal event path. Synthetic fixtures may test edge cases but cannot independently approve a sense.
- No Groq/Gemini live generation, paid APIs, Preview, Production, merge, or deployment without separate explicit approval.
- A failed or blocked sense remains pending; continue other groups rather than stopping the batch.
- Update the official count only after independent review accepts the exact evidence.

## Exit gate

Phase 1 is complete only when all 50 senses have individually passing functional evidence, independent review, and registry/report records tied to the same tested commit. Any missing or failed item remains unapproved.
