# OWASP: password storage

Source: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (read 2026-12-16)

- Never store passwords in plain text or with fast hashes (SHA-256). Use a slow, salted, adaptive hash.
- Preference order:
  - **Argon2id**: at least 19 MiB memory, 2 iterations, parallelism 1.
  - **scrypt** if Argon2id isn't available: N (CPU/memory cost) ≥ 2^17, r (block size) = 8, p = 1.
  - bcrypt (legacy): work factor ≥ 10; input limit 72 bytes.
  - PBKDF2-HMAC-SHA-256 only when FIPS-140 is required: ≥ 600,000 iterations.
- Unique random salt per password, stored with the hash.
- A pepper (a secret shared by all hashes, kept outside the database) adds defence in depth but no protection on its own.
- Compare hashes in constant time.

Hookline: Node's built-in `crypto.scrypt` (no native Argon2 dependency), with N = 2^17, r = 8, p = 1. N = 2^17 needs `maxmem` above Node's 32 MiB default (128·N·r = 128 MiB). Stored format `scrypt$<saltHex>$<hashHex>` in `CONSOLE_PASSWORD_HASH`. Verify with `crypto.timingSafeEqual`. A hash that predates these parameters must be regenerated with `npm run hash-password`.
