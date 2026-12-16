# GitHub fine-grained personal access tokens

Sources:
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- Permission needed per endpoint, e.g. https://docs.github.com/en/rest/git/trees ("Contents" repository permission: write)
(read 2026-12-16)

- Fine-grained tokens can be limited to **only selected repositories** and to individual permissions.
- Every Git Database and Contents write endpoint used by approve needs **"Contents" repository permission (write)**. Reads need Contents (read). Metadata (read) is granted automatically.
- Editing `.github/workflows/*` would also need "Workflows". Hookline doesn't grant it, and the allow-list blocks `.github/` anyway.
- Set an expiration and rotate. An organisation may require approval before a token works on its repos.
- Store it only in the Netlify env var `GITHUB_TOKEN`. Never in the repo, logs or the browser.

D6 setup (lead-only): Resource owner = repo owner; Repository access = Only select repositories → this repo; Permissions → Contents: Read and write; set an expiry.
