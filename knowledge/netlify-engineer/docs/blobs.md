# Netlify Blobs

Source: https://docs.netlify.com/build/data-and-storage/netlify-blobs/ (read 2026-12-16)

- `import { getStore } from "@netlify/blobs"`. Inside a function no credentials are needed.
- Eventually consistent by default (up to 60 s). Use `getStore({ name: "jobs", consistency: "strong" })` when a read must see a just-made write.
- Limits: 5 GB per object, 600-byte keys, 2 KB metadata. Store names have no `/` or `:` and are at most 64 bytes.
- API: `set`, `setJSON`, `get(key, {type:"json"})`, `getWithMetadata`, `getMetadata`, `delete`, `list({prefix})`.
- Local dev: `netlify dev` emulates Blobs. In unit tests, mock `@netlify/blobs`.
