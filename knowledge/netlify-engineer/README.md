# Knowledge: netlify-engineer (Sol)

- `docs/functions-and-limits.md`: function signature, config, time and size limits, rate limiting.
- `docs/env-vars-free-plan.md`: environment variables and what the Free plan means for secrets.
- `docs/blobs.md`: Netlify Blobs basics.
- `docs/headers-and-deploys.md`: custom headers (and where they don't apply), deploys, rollback.
- `examples/netlify.toml`: a good Hookline config.
- `examples/hello.mts`: a minimal modern function with config path, rate limit and its own headers; tested by `node hello.test.mjs`.
- `examples/smoke-check.mjs`: post-deploy smoke checks; `node smoke-check.mjs --self-test` runs them against a local fake site.
