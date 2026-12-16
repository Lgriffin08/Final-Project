# Headers, deploys and rollback

Sources:
- https://docs.netlify.com/manage/routing/headers/
- https://docs.netlify.com/deploy/deploy-overview/
- https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/
(read 2026-12-16)

Headers:
- Set them in `netlify.toml` `[[headers]] for = "/*" [headers.values]` or in `public/_headers`.
- **They apply only to files Netlify serves from its store. Functions (and proxies) must set their own headers.**
- Wildcards `*` anywhere in a segment; `:placeholder` only at a segment start; never both in one segment.
- Multi-value headers in toml use a multi-line string; Netlify joins them with commas.
- Ignored or reserved: `Content-Length`, `Content-Encoding`, `Date`, `Location` (use redirects), `Server`, `Transfer-Encoding`, and others. `Set-Cookie` may be overridden.
- Headers are global for all deploy contexts unless you copy a context-specific `_headers` in the build command.

Deploys:
- Continuous deployment: every push to the production branch (`main`) builds and publishes. Pushes to other branches make branch/deploy previews if enabled.
- A failed build doesn't replace the live site.
- Rollback: Deploys → pick an older published deploy → "Publish deploy". Treat auto-publishing state as something to check after a rollback, not assume.
- Build hooks (POST URL) can trigger a build without a commit.
