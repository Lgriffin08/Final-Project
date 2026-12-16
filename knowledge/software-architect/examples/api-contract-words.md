# Contract: GET /api/words (example)

| | |
| --- | --- |
| Function | `netlify/functions/words.mts` |
| Auth | none (public) |
| Rate limit | 60 requests / 60 s per IP (`config.rateLimit`) |

## Request
`GET /api/words?mode=rhyme&word=heart&syllables=1&max=50`

| Param | Rule |
| --- | --- |
| `mode` | `rhyme` \| `near` \| `sounds` \| `means` (required) |
| `word` | 1-40 chars, `[a-z' -]`, trimmed, lower-cased (required) |
| `syllables` | integer 1-8 (optional, default = syllables of `word`) |
| `max` | integer 1-100 (default 50) |

## 200 response
```json
{ "query": {"mode":"rhyme","word":"heart","syllables":1},
  "results": [{"word":"part","syllables":1,"fit":91,"label":"Strong","pos":"n"}],
  "attribution": {"text":"Powered by Datamuse","url":"https://www.datamuse.com/api/"} }
```
Headers: `Cache-Control: public, max-age=3600`, `Netlify-CDN-Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`.

## Errors (all `Cache-Control: no-store`, body `{ "error": { "code", "message" } }`)
| Status | code | When |
| --- | --- | --- |
| 400 | `bad_request` | invalid parameter |
| 429 | `rate_limited` | Netlify rate limit hit |
| 502 | `upstream_error` | Datamuse failed or timed out (8 s) |
