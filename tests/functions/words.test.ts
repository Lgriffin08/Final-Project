import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import handler, { config } from "../../netlify/functions/words.mts";

// Never call real Datamuse: every test stubs globalThis.fetch.
type Route = (u: URL) => unknown;
const ctx = {} as any;
const call = (qs: string, init?: RequestInit) => handler(new Request(`https://hookline.test/api/words?${qs}`, init), ctx);

// Doc 01 live response fields (2026-12-16), trimmed.
const HEART_RHY = [
  { word: "impart", score: 63035, numSyllables: 2, tags: ["v", "f:2.140931"] },
  { word: "tart", score: 40000, numSyllables: 1, tags: ["n", "adj", "f:0.9"] },
  { word: "part", score: 23055, numSyllables: 1, tags: ["n", "v", "adj", "adv", "f:382.256420"] },
];
const HEART_TARGET = [{ word: "heart", score: 1, numSyllables: 1, tags: ["query", "n"] }];

let calls: URL[];
function mockDatamuse(route: Route) {
  calls = [];
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    const u = new URL(String(input));
    calls.push(u);
    const body = route(u);
    if (body instanceof Response) return body;
    return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}
const defaultRoute: Route = (u) => {
  const p = u.searchParams;
  if (p.get("qe") === "sp") return HEART_TARGET;
  if (p.has("rel_rhy")) return HEART_RHY;
  if (p.has("rel_nry")) return [{ word: "hard", score: 500, numSyllables: 1, tags: ["adj", "f:300"] }];
  if (p.has("ml")) return [{ word: "soul", score: 9, numSyllables: 1, tags: ["n"] }, { word: "ticker", score: 10, numSyllables: 2, tags: ["n"] }];
  return [];
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  delete process.env.DATAMUSE_API_KEY;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete process.env.DATAMUSE_API_KEY;
});

describe("config", () => {
  it("routes /api/words, GET only, 120/min per IP", () => {
    expect(config.path).toBe("/api/words");
    expect(config.method).toBe("GET");
    expect(config.rateLimit).toEqual({ windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] });
  });
});

describe("GET /api/words rhyme", () => {
  it("returns ranked candidates with fit, label, attribution and cache headers", async () => {
    mockDatamuse(defaultRoute);
    const res = await call("word=Heart&mode=rhyme");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=86400");
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toBe("public, s-maxage=604800");
    const body = await res.json();
    expect(body).toMatchObject({ mode: "rhyme", word: "heart", wanted: 1, targetPos: "n", fallback: false });
    expect(body.attribution).toEqual({ text: "Word data from the Datamuse API", url: "https://www.datamuse.com/api/" });
    expect(body.results[0]).toMatchObject({ word: "part", fit: 91, label: "Strong", source: "rel_rhy" });
    expect(body.results.find((r: any) => r.word === "impart")).toMatchObject({ fit: 70, label: "Good" });
    // No raw Datamuse score leaks to the client.
    expect(body.results[0]).not.toHaveProperty("score");
  });

  it("sends only allow-listed params, md=fsp, to api.datamuse.com", async () => {
    mockDatamuse(defaultRoute);
    await call("word=heart&max=500&topics=summer,rain");
    const main = calls.find((u) => u.searchParams.has("rel_rhy"))!;
    expect(main.origin + main.pathname).toBe("https://api.datamuse.com/words");
    expect(Object.fromEntries(main.searchParams)).toEqual({ rel_rhy: "heart", md: "fsp", max: "100", topics: "summer,rain" });
    const allowed = ["rel_rhy", "rel_nry", "sl", "sp", "ml", "topics", "md", "max", "qe"];
    for (const u of calls) for (const k of u.searchParams.keys()) expect(allowed).toContain(k);
  });

  it("uses the syllables param as wanted", async () => {
    mockDatamuse(defaultRoute);
    const body = await (await call("word=heart&syllables=2")).json();
    expect(body.wanted).toBe(2);
    const fit = Object.fromEntries(body.results.map((r: any) => [r.word, r.fit]));
    // wanted=2 lifts impart (70 -> 78) and lowers part (91 -> 83).
    expect(fit).toMatchObject({ part: 83, impart: 78 });
  });

  it("near mode uses rel_nry with rhymeQuality 0.6", async () => {
    mockDatamuse(defaultRoute);
    const body = await (await call("word=heart&mode=near")).json();
    expect(calls.some((u) => u.searchParams.get("rel_nry") === "heart")).toBe(true);
    expect(body.results[0]).toMatchObject({ word: "hard", source: "rel_nry" });
  });

  it("sounds mode uses sl", async () => {
    mockDatamuse((u) => (u.searchParams.get("qe") ? HEART_TARGET : u.searchParams.has("sl") ? [{ word: "hurt", score: 5, numSyllables: 1, tags: ["v"] }] : []));
    const body = await (await call("word=heart&mode=sounds")).json();
    expect(body.results[0]).toMatchObject({ word: "hurt", source: "sl" });
    expect(body.fallback).toBe(false);
  });

  it("means mode uses ml, puts same-syllable words first, no fit", async () => {
    mockDatamuse(defaultRoute);
    const body = await (await call("word=heart&mode=means")).json();
    expect(calls.some((u) => u.searchParams.get("ml") === "heart")).toBe(true);
    expect(body.results.map((r: any) => r.word)).toEqual(["soul", "ticker"]);
    expect(body.results[0]).toMatchObject({ fit: null, label: null, sameSyllables: true });
  });

  it("lookup mode returns the word's syllable count", async () => {
    mockDatamuse((u) => (u.searchParams.get("sp") === "beautiful" ? [{ word: "beautiful", score: 1, numSyllables: 3, tags: ["adj"] }] : []));
    const res = await call("mode=lookup&word=Beautiful");
    const body = await res.json();
    expect(body).toMatchObject({ mode: "lookup", word: "beautiful", numSyllables: 3 });
    expect(Object.fromEntries(calls[0].searchParams)).toEqual({ sp: "beautiful", qe: "sp", md: "sp", max: "1" });
  });

  it("lookup of an unknown word returns numSyllables null", async () => {
    mockDatamuse(() => []);
    expect((await (await call("mode=lookup&word=zzqx")).json()).numSyllables).toBeNull();
  });
});

describe("fallback when rel_rhy returns []", () => {
  it("falls back to sl + sp=*suffix, labels results as fallback (0.4), caches briefly", async () => {
    mockDatamuse((u) => {
      const p = u.searchParams;
      if (p.get("qe") === "sp") return HEART_TARGET;
      if (p.has("rel_rhy")) return [];
      if (p.get("sl") === "heart" && p.get("sp") === "*art")
        return [{ word: "heart", score: 99, numSyllables: 1, tags: ["n"] }, { word: "cart", score: 50, numSyllables: 1, tags: ["n", "f:20"] }];
      return [];
    });
    const res = await call("word=heart");
    const body = await res.json();
    expect(body.fallback).toBe(true);
    expect(body.results.map((r: any) => r.word)).toEqual(["cart"]); // target itself removed
    expect(body.results[0].source).toBe("sl");
    // 0.35*0.4 + 0.25*1 + 0.2*fam(20) + 0.1*1 + 0.1*1
    expect(body.results[0].fit).toBe(68);
    expect(res.headers.get("Netlify-CDN-Cache-Control")).toBe("public, s-maxage=3600");
  });

  it("tries plain sl when the suffix query is also empty", async () => {
    mockDatamuse((u) => {
      const p = u.searchParams;
      if (p.get("qe") === "sp") return HEART_TARGET;
      if (p.has("sl") && !p.has("sp")) return [{ word: "hurt", score: 5, numSyllables: 1, tags: ["v"] }];
      return [];
    });
    const body = await (await call("word=heart")).json();
    expect(body.results.map((r: any) => r.word)).toEqual(["hurt"]);
    expect(calls.filter((u) => u.searchParams.has("sl"))).toHaveLength(2);
  });

  it("everything empty -> 200 with an empty list", async () => {
    mockDatamuse(() => []);
    const res = await call("word=zzqx");
    expect(res.status).toBe(200);
    expect((await res.json()).results).toEqual([]);
  });
});

describe("validation and errors", () => {
  it.each([
    ["word=heart&rel_rhy=x", "unknown_param"],
    ["word=heart&mode=spell", "mode"],
    [`word=${"a".repeat(41)}`, "word"],
    ["word=h3art", "word"],
    ["word=heart&syllables=9", "syllables"],
    ["word=heart&max=abc", "max"],
  ])("%s -> 400 without calling upstream", async (qs, f) => {
    const fn = mockDatamuse(defaultRoute);
    const res = await call(qs);
    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ error: "invalid_query", field: f });
    expect(fn).not.toHaveBeenCalled();
  });

  it("non-GET -> 405", async () => {
    const fn = mockDatamuse(defaultRoute);
    const res = await call("word=heart", { method: "POST", body: "{}" });
    expect(res.status).toBe(405);
    expect(fn).not.toHaveBeenCalled();
  });

  it.each([
    ["HTTP 500", () => new Response("Internal details: db-7 down", { status: 500 })],
    ["non-JSON", () => new Response("<html>oops</html>", { status: 200 })],
    ["non-array JSON", () => ({ error: "bad" })],
  ])("upstream %s -> generic 502, no upstream details", async (_n, body) => {
    mockDatamuse(body as Route);
    const res = await call("word=heart");
    expect(res.status).toBe(502);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: "upstream_unavailable" });
    expect(text).not.toMatch(/db-7|oops|datamuse/i);
  });

  it("network failure -> 502", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("connect ECONNREFUSED"); }));
    const res = await call("word=heart");
    expect(res.status).toBe(502);
  });
});

describe("DATAMUSE_API_KEY", () => {
  it("unset: requests still work", async () => {
    mockDatamuse(defaultRoute);
    expect((await call("word=heart")).status).toBe(200);
  });

  it("set: never echoed in the response or logs, and not sent in a guessed format", async () => {
    process.env.DATAMUSE_API_KEY = "test-key-not-real-123";
    const fn = mockDatamuse(defaultRoute);
    const res = await call("word=heart");
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain("test-key-not-real-123");
    for (const u of calls) expect(u.toString()).not.toContain("test-key-not-real-123");
    for (const [, init] of fn.mock.calls as any[]) {
      for (const [, v] of new Headers(init?.headers)) expect(v).not.toContain("test-key-not-real-123");
    }
    // Also on a failure path:
    mockDatamuse(() => new Response("x", { status: 503 }));
    await call("word=heart");
    for (const args of (console.error as any).mock.calls) expect(args.join(" ")).not.toContain("test-key-not-real-123");
  });
});
