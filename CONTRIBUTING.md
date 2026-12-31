# Contributing to shadow-ats-piercer

Contributions adding new Shadow-DOM edge cases, React 19 controlled input tests, or portal signatures are welcome.

1. Keep runtime dependencies at **0**.
2. Add a deterministic unit test in `test/piercer.test.mjs` (`node --test`).
3. Run `npm test && npm run benchmark` before opening a PR.
