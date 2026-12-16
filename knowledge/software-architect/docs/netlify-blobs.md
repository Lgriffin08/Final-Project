# Netlify Blobs

Source: https://docs.netlify.com/build/data-and-storage/netlify-blobs/ (read 2026-12-16)

- Key-value object store bound to the site, used from functions via `@netlify/blobs` (`getStore(name)`).
- **Eventually consistent by default**: changes can take up to 60 s to show everywhere. Use `getStore({ name, consistency: "strong" })` for job state that a poll reads right after a write.
- Limits: 5 GB per object; keys up to 600 bytes; metadata up to 2 KB.
- Store names can't contain `/` or `:` and are at most 64 bytes. Keys can contain `/` (use it for prefixes like `{sessionId}/{jobId}`).
- Methods: `set`, `setJSON`, `get(key, { type: "json" })`, `getWithMetadata`, `delete`, `list({ prefix })`.
- Deploy-scoped stores (`getDeployStore`) vanish with the deploy; site-wide stores persist.

Hookline stores: `jobs` (strong), `proposals` (strong), `counters` (daily Claude cap).
