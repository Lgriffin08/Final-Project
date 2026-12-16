#!/usr/bin/env node
// Tiny static server for local preview and Playwright e2e. Serves public/
// with the same security headers as production (the CSP is read from
// netlify.toml, so the two can't drift). No dependencies, no Functions.
//
// /api/* is NOT implemented here: it returns 501 JSON. E2E tests must stub
// every /api/* call with page.route() (test-automation skill), so no test can
// reach Datamuse, Anthropic or GitHub. Use `netlify dev` for real Functions.
//
// D5: reads only PORT and HOST, never secret env vars.
//
// Usage: node scripts/static-server.mjs [--port 4173]

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PUBLIC_DIR = join(ROOT_DIR, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

async function loadCsp() {
  try {
    const toml = await readFile(join(ROOT_DIR, "netlify.toml"), "utf8");
    const m = toml.match(/^\s*Content-Security-Policy\s*=\s*"([^"]+)"/m);
    if (m) return m[1];
  } catch {
    /* fall through */
  }
  return "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'";
}

function securityHeaders(csp) {
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}

function cacheControlFor(pathname) {
  if (pathname === "/sw.js" || pathname.endsWith(".html") || pathname === "/" ||
      pathname === "/manifest.webmanifest" || pathname === "/agents.json") return "no-cache";
  return "public, max-age=0, must-revalidate";
}

/** Map a URL path to a file inside public/, or null if it escapes. */
export function resolveSafe(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0") || decoded.includes("\\")) return null;
  const full = normalize(join(PUBLIC_DIR, decoded));
  if (full !== PUBLIC_DIR && !full.startsWith(PUBLIC_DIR + sep)) return null;
  return full;
}

async function fileFor(pathname) {
  const full = resolveSafe(pathname);
  if (!full) return null;
  try {
    const s = await stat(full);
    if (s.isFile()) return full;
    if (s.isDirectory()) {
      const index = join(full, "index.html");
      if ((await stat(index)).isFile()) return index;
    }
  } catch {
    /* not found */
  }
  return null;
}

export async function startServer({ port = 4173, host = "127.0.0.1" } = {}) {
  const baseHeaders = securityHeaders(await loadCsp());

  const server = createServer(async (req, res) => {
    const send = (status, headers, body) => {
      res.writeHead(status, { ...baseHeaders, ...headers });
      res.end(req.method === "HEAD" ? undefined : body);
    };
    let url;
    try {
      url = new URL(req.url ?? "/", "http://localhost");
    } catch {
      return send(400, { "Content-Type": "text/plain" }, "bad request");
    }

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return send(501, { "Content-Type": "application/json", "Cache-Control": "no-store" },
        JSON.stringify({ error: "not_implemented_in_static_server" }));
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      return send(405, { Allow: "GET, HEAD", "Content-Type": "text/plain" }, "method not allowed");
    }

    const file = await fileFor(url.pathname);
    if (!file) {
      const notFound = await fileFor("/404.html");
      const body = notFound ? await readFile(notFound) : "not found";
      return send(404, { "Content-Type": notFound ? MIME[".html"] : "text/plain", "Cache-Control": "no-cache" }, body);
    }
    const body = await readFile(file);
    const headers = {
      "Content-Type": MIME[extname(file).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": cacheControlFor(url.pathname),
    };
    if (url.pathname === "/sw.js") headers["Service-Worker-Allowed"] = "/";
    if (url.pathname === "/console.html") headers["Cache-Control"] = "no-store";
    return send(200, headers, body);
  });

  await new Promise((ok, fail) => {
    server.once("error", fail);
    server.listen(port, host, ok);
  });
  return server;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argIdx = process.argv.indexOf("--port");
  const port = Number(argIdx > -1 ? process.argv[argIdx + 1] : process.env.PORT ?? 4173);
  const host = process.env.HOST ?? "127.0.0.1";
  const server = await startServer({ port, host });
  console.log(`Hookline static server: http://${host}:${server.address().port} (serving public/)`);
}
