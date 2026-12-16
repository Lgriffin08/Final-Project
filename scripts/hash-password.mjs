#!/usr/bin/env node
// Prints the scrypt hash for the Agent Console password, in the format the
// auth-login function verifies:  scrypt$<saltHex>$<hashHex>
//
// The password is read from stdin only: never from argv (shell history, ps)
// and never from environment variables (D5). Nothing but the hash is printed.
//
// Usage (interactive, input hidden):   npm run hash-password
// Usage (piped):                        printf '%s' "$PW" | npm run -s hash-password
//
// Parameters (must match netlify/functions/_shared/auth.ts):
//   salt 16 random bytes, key length 64 bytes, OWASP minimum scrypt cost
//   N=2^17, r=8, p=1, maxmem 256 MiB (128*N*r = 128 MiB, above Node's 32 MiB
//   default). The password is normalized with NFKC before hashing; the
//   verifier must do the same.

import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scrypt = promisify(scryptCb);
export const SALT_BYTES = 16;
export const KEY_LEN = 64;
export const MIN_LENGTH = 12;
export const SCRYPT_PARAMS = Object.freeze({ N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });

export async function hashPassword(password) {
  if (typeof password !== "string") throw new Error("password must be a string");
  const normalized = password.normalize("NFKC");
  if (normalized.length < MIN_LENGTH) {
    throw new Error(`password must be at least ${MIN_LENGTH} characters`);
  }
  const salt = randomBytes(SALT_BYTES);
  const key = await scrypt(normalized, salt, KEY_LEN, SCRYPT_PARAMS);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

function readHidden(prompt) {
  return new Promise((resolvePw, reject) => {
    const { stdin, stderr } = process;
    stderr.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let pw = "";
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stderr.write("\n");
          return resolvePw(pw);
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          stderr.write("\n");
          return reject(new Error("cancelled"));
        }
        if (ch === "\u007f" || ch === "\b") pw = pw.slice(0, -1);
        else pw += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function readPiped() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  // Strip one trailing newline (from echo / heredoc), keep everything else.
  return Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
}

async function main() {
  let password;
  if (process.stdin.isTTY) {
    password = await readHidden("Console password: ");
    const again = await readHidden("Repeat password: ");
    if (password !== again) throw new Error("passwords do not match");
  } else {
    password = await readPiped();
  }
  process.stdout.write((await hashPassword(password)) + "\n");
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`hash-password: ${err.message}`);
    process.exit(1);
  });
}
