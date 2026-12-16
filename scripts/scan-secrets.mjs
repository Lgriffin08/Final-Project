#!/usr/bin/env node
// Fails (exit 1) if a token pattern appears in a directory, default public/.
// Runs last in `npm run build`, so a hit stops the Netlify deploy (D5).
//
// D5 rule: this script never reads environment variables. It only knows the
// public token *prefixes*, never real values, and it never prints a match:
// it reports file:line and the pattern name only, so a leaked token is not
// copied into the build log.
//
// Usage: node scripts/scan-secrets.mjs [dir ...]   (default: public)

import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PATTERNS = [
  { name: "Anthropic API key (sk-ant-)", re: /sk-ant-/ },
  { name: "GitHub fine-grained PAT (github_pat_)", re: /github_pat_/ },
  { name: "GitHub classic PAT (ghp_)", re: /ghp_/ },
];

const MAX_BYTES = 20 * 1024 * 1024; // skip anything absurdly large, but say so

async function* walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === "ENOENT") return;
    throw err;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      yield* walk(full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}

export async function scan(dirs) {
  const hits = [];
  const skipped = [];
  let files = 0;
  for (const dir of dirs) {
    for await (const file of walk(dir)) {
      const info = await stat(file);
      if (info.size > MAX_BYTES) {
        skipped.push(file);
        continue;
      }
      files++;
      // latin1 keeps every byte, so patterns in binaries are found too.
      const text = (await readFile(file)).toString("latin1");
      const lines = text.split("\n");
      for (let i = 0; i < lines.length; i++) {
        for (const p of PATTERNS) {
          if (p.re.test(lines[i])) hits.push({ file, line: i + 1, pattern: p.name });
        }
      }
    }
  }
  return { hits, skipped, files };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const dirs = process.argv.slice(2);
  if (dirs.length === 0) dirs.push("public");
  const { hits, skipped, files } = await scan(dirs);
  const cwd = process.cwd();
  for (const f of skipped) {
    console.error(`scan:secrets: file too large to scan: ${relative(cwd, f)}`);
  }
  if (hits.length > 0 || skipped.length > 0) {
    for (const h of hits) {
      console.error(`scan:secrets: ${relative(cwd, h.file)}:${h.line}: ${h.pattern}`);
    }
    console.error(`scan:secrets: FAILED (${hits.length} hit(s), ${skipped.length} unscanned). Remove the secret, rotate it, and rebuild.`);
    process.exit(1);
  }
  console.log(`scan:secrets: OK (${files} file(s) in ${dirs.join(", ")})`);
}
