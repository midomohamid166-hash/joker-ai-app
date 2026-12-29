# Book approval and test-change audit

## Approval boundary

- Only catalog entries 1–165 are explicitly marked `approved: true`.
- Books 174–210 remain registered as legacy definitions with `approved: false`; they are not exposed by `JokerLearning.books()`, `bookFor()`, section retrieval, prompt construction, or the retrieval corpus.
- Knowledge-index entries 174–210 expose no title, path, or summary path and report `unapproved`.
- IDs 166–173 remain absent and denied by default.
- No book content files were deleted by this change.

## Replacements for removed tests

### `tests/joker-books.test.cjs`

The following old tests asserted that books 174 or 179–210 were approved, selectable, or retrievable. Those assertions conflict with the new 1–165-only approval rule, so they were replaced with per-ID denial tests in `tests/joker-books-unapproved.test.cjs` (37 tests, one for each ID 174–210), plus approved-catalog and sandbox-only checks.

1. `Joker Learning registers Book 174 and maps commerce prompts`
2. `Book 174 has all named sections and the sandbox example`
3. `Book 179 source retrieval answers an idempotency question from the actual book text`
4. `Book 180 retrieves evidence for prediction and reconciliation from its own content`
5. `Book 181 retrieves TCP and UDP protocol evidence from its own content`
6. `Book 182 retrieves atomic cancellation and matchmaking ticket evidence`
7. `Book 183 retrieves the unique settlement and duplicate reward rule`
8. `Book 184 retrieves readiness and drain guidance from its source`
9. `Book 185 retrieves server-authority and client-tampering defenses`
10. `Book 186 retrieves evidence distinguishing network RTT from server tick time`
11. `Book 187 retrieves transactional outbox guidance from its own source`
12. `Book 188 retrieves backup restore and recovery evidence`
13. `Book 189 retrieves WebRTC signaling versus media-plane evidence`
14. `Book 190 retrieves load, stress and soak testing distinctions`
15. `Book 191 retrieves mobile background-work checkpoint guidance`
16. `Book 192 retrieves modular-monolith decision guidance`
17. `Book 193 retrieves tenant-isolation rules from its source`
18. `Book 194 retrieves frontend state-management distinctions`
19. `Book 195 retrieves idempotency-key behavior from its source`
20. `Book 196 retrieves the unique-constraint race-condition explanation`
21. `Book 197 retrieves native-bridge contract guidance`
22. `Book 198 retrieves CI report evidence about skipped and unrun tests`
23. `Book 199 retrieves the ingest-origin-CDN distinction`
24. `Book 200 retrieves jitter-buffer latency guidance`
25. `Book 201 retrieves keyframe alignment guidance for adaptive bitrate`
26. `Book 202 retrieves STUN versus TURN source evidence`
27. `Book 203 retrieves live-manifest versus immutable-segment cache guidance`
28. `Book 204 retrieves the distinction between broadcast and recording states`
29. `Book 205 retrieves RTO and RPO definitions from its source`
30. `Book 206 retrieves the modular-monolith and service-boundary guidance`
31. `Book 207 retrieves outbox and idempotent-consumer source guidance`
32. `Book 208 retrieves readiness and liveness probe guidance`
33. `Book 209 retrieves cache-stampede mitigation from its source`
34. `Book 210 retrieves the SLI, SLO and SLA definitions from its source`

The old sandbox-only safety test was retained under the name `Sandbox helper remains local-only and has no real payment provider or card fields`.

### `tests/joker-learning-books.test.cjs`

1. `Joker Learning routes practical requests to books 174-178` — replaced because those books are unapproved.
2. `books 174-178 have linked content, summaries, and twelve numbered sections` — replaced because unapproved content must not be exposed.
3. `books 174-178 retrieve evidence from their own source and expose the matching summary` — replaced with denial checks for 174–210 and positive retrieval checks for approved books.
4. `book 180 section 13 retrieval supports Arabic and Persian digits` — moved to an approved-book fixture; section-number parsing remains covered by `server/tests/book-section.test.js` and `tests/book-section-move.test.cjs`.

### `tests/joker-book-retrieval.test.cjs`

1. `English book titles are classified by category when catalog IDs are unknown` — replaced by a check that category inference cannot override approval.
2. `program requests retrieve verified backend/API paragraphs from Book 195` — replaced with approved Book 1 content.
3. `game requests retrieve authoritative netcode paragraphs from game books` — replaced with approved Book 31 content; 179–210 are blocked.
4. `design requests retrieve real UI design paragraphs from Book 19` — retained in intent with an approved Book 19 fixture.
5. `knowledge agent searches the full available corpus then identifies the game target` — narrowed to approved corpus only.
6. `specialist scope never cites an unrelated game book to image/design` — retained in intent with approved-only sources.
7. `book numbers 166-173 are excluded even if a caller supplies fake catalog rows` — broadened to post-165 and caller-supplied unapproved books.
8. `offline app example returns actual fragments from Book 176` — replaced with approved Book 1 content.

The test `missing or irrelevant content returns no evidence and does not fabricate a source` was unchanged.

### Other fixture updates

- `tests/book-content-injection.test.cjs`: the positive section-injection fixture for Book 180 was changed to approved Book 165; explicit rejection coverage for unapproved Book 207 and gap ID 168 was added.
- `server/tests/book-section.test.js`: the section parser fixture moved from Book 180 to approved Book 165. The parser behavior remains covered independently by the new `tests/book-section-move.test.cjs`.
- `tests/joker-legacy-books.test.cjs`: no test names were removed; the suite remains in the isolated book change set.
