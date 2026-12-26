# Joker AI knowledge library

- Official numbered books: **166**.
- First book: `knowledge/books/001.md`.
- Last book: `knowledge/books/166.md`.
- Book 135: `Joker Project Guide` — Joker project identity and development rules.
- Book 166: `Mimo Character Guide` — Mimo identity, visual design, rig, animation states, and documented integration.
- The searchable index is `joker-knowledge.js`; each catalog entry must point to an existing numbered Markdown file.
- The retrieval tests are in `tests/knowledge-attribution.test.cjs`.

## Numbering rule

**No books after 166 unless the project owner explicitly decides to add them.** Do not infer, reserve, or generate additional book numbers. Keep the catalog count and highest ID synchronized with the files and tests.

## Retrieval separation

- Questions specifically about Joker project identity and its development rules should retrieve book 135.
- Questions specifically about Mimo should retrieve book 166.
- Questions about their relationship may retrieve both, but answers must distinguish what each source actually documents.
- Do not attribute undocumented personality, dialogue, authority, or capabilities to Mimo. Missing information must remain explicitly marked as missing.
