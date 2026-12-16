# Knowledge: datamuse-api-integrator (Lex)

The lead's brief pointed this expert at open-meteo.com. Hookline is a rhyme app and uses **Datamuse**, not weather data, so this folder covers Datamuse instead.

- `docs/datamuse-words-endpoint.md`: parameters, metadata flags, rhyme relations, limits.
- `docs/datamuse-api-key-2027.md`: the February 2027 key change and attribution.
- `docs/caching.md`: HTTP and Netlify CDN caching for `/api/words`.
- `examples/fit-score.mjs`: runnable Fit score with the doc-01 fixtures (`node examples/fit-score.mjs`).
- `examples/build-query.mjs`: runnable query builder plus validation (`node examples/build-query.mjs`).
- `examples/sample-response.json`: a real `rel_rhy=heart&md=fsp` response (trimmed), captured 2026-12-16.
