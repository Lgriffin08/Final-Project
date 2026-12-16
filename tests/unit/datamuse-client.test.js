import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  LRU,
  buildWordsUrl,
  parseTopics,
  createWordsClient,
  debounce,
  WordsError,
  ENDPOINT,
} from "../../public/src/lib/datamuse.js";

const json = (data, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } }));

const rhymePayload = (mode, words) => ({
  mode,
  word: "heart",
  wanted: 1,
  fallback: false,
  results: words.map((w) => ({ word: w, fit: 80, label: "Strong" })),
  attribution: { text: "Word data from the Datamuse API", url: "https://www.datamuse.com/api/" },
});

describe("buildWordsUrl", () => {
  it("is same-origin /api/words, sorted keys, lowercase trimmed word", () => {
    expect(buildWordsUrl({ word: "  HeArt ", mode: "rhyme", max: 20 })).toBe("/api/words?max=20&mode=rhyme&word=heart");
  });
  it("equal queries produce the same URL regardless of input order", () => {
    const a = buildWordsUrl({ topics: ["Summer", "rain"], word: "Heart", syllables: 1 });
    const b = buildWordsUrl({ syllables: 1, word: "heart", topics: "summer, rain" });
    expect(a).toBe(b);
    expect(a.startsWith(`${ENDPOINT}?`)).toBe(true);
  });
  it("caps max at 100 and keeps only 5 topics", () => {
    const url = new URL(buildWordsUrl({ word: "x", max: 500, topics: "a b c d e f g" }), "https://h.test");
    expect(url.searchParams.get("max")).toBe("100");
    expect(url.searchParams.get("topics")).toBe("a,b,c,d,e");
  });
  it("never points at Datamuse", () => {
    expect(buildWordsUrl({ word: "heart" })).not.toMatch(/datamuse/i);
  });
});

describe("parseTopics", () => {
  it("splits on commas and spaces and flags truncation", () => {
    expect(parseTopics("Summer, heartbreak")).toEqual({ topics: ["summer", "heartbreak"], truncated: false });
    expect(parseTopics("a,b,c,d,e,f").truncated).toBe(true);
    expect(parseTopics("").topics).toEqual([]);
  });
});

describe("LRU", () => {
  it("evicts the least recently used entry", () => {
    const c = new LRU(2);
    c.set("a", 1).set("b", 2);
    c.get("a");
    c.set("c", 3);
    expect(c.has("a")).toBe(true);
    expect(c.has("b")).toBe(false);
    expect(c.size).toBe(2);
  });
});

describe("createWordsClient", () => {
  it("findRhymes lists perfect first, then near (deduplicated), only via /api/words", async () => {
    const fetchImpl = vi.fn((url) => {
      const mode = new URL(url, "https://h.test").searchParams.get("mode");
      return json(mode === "rhyme" ? rhymePayload("rhyme", ["part", "start"]) : rhymePayload("near", ["start", "hard"]));
    });
    const client = createWordsClient({ fetchImpl });
    const r = await client.findRhymes("Heart");
    expect(r.perfect.map((x) => x.word)).toEqual(["part", "start"]);
    expect(r.near.map((x) => x.word)).toEqual(["hard"]);
    expect(r.attribution.url).toBe("https://www.datamuse.com/api/");
    for (const [url] of fetchImpl.mock.calls) expect(url.startsWith("/api/words?")).toBe(true);
  });

  it("does not query for fewer than 2 characters", async () => {
    const fetchImpl = vi.fn();
    const client = createWordsClient({ fetchImpl });
    expect(await client.findRhymes("a")).toBeNull();
    expect(await client.findRhymes(" ")).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("caches lookups (LRU) and shares in-flight requests", async () => {
    const fetchImpl = vi.fn(() => json({ mode: "lookup", word: "heart", numSyllables: 1 }));
    const client = createWordsClient({ fetchImpl });
    const [a, b] = await Promise.all([client.lookupSyllables("heart"), client.lookupSyllables("HEART")]);
    expect(a).toBe(1);
    expect(b).toBe(1);
    expect(await client.lookupSyllables("heart")).toBe(1);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(client.cachedSyllables("heart")).toBe(1);
    expect(client.cachedSyllables("unseen")).toBeUndefined();
  });

  it("maps a network failure to an offline error with the documented copy", async () => {
    const client = createWordsClient({ fetchImpl: () => Promise.reject(new TypeError("Failed to fetch")) });
    const err = await client.getWords({ word: "heart" }).catch((e) => e);
    expect(err).toBeInstanceOf(WordsError);
    expect(err.kind).toBe("offline");
    expect(err.message).toBe("You're offline. Recent words still work");
  });

  it.each([
    [400, "invalid"],
    [429, "rate_limited"],
    [502, "upstream"],
    [500, "http"],
  ])("maps HTTP %i to %s and does not cache it", async (status, kind) => {
    const fetchImpl = vi.fn(() => json({ error: "x" }, status));
    const client = createWordsClient({ fetchImpl });
    const err = await client.getWords({ word: "heart" }).catch((e) => e);
    expect(err.kind).toBe(kind);
    expect(err.status).toBe(status);
    expect(client.cache.size).toBe(0);
  });
});

describe("debounce", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("fires once, 300 ms after the last call", () => {
    const fn = vi.fn();
    const d = debounce(fn);
    d("h");
    d("he");
    vi.advanceTimersByTime(299);
    expect(fn).not.toHaveBeenCalled();
    d("hea");
    vi.advanceTimersByTime(300);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("hea");
  });

  it("cancel drops a pending call", () => {
    const fn = vi.fn();
    const d = debounce(fn, 100);
    d();
    d.cancel();
    vi.advanceTimersByTime(200);
    expect(fn).not.toHaveBeenCalled();
  });
});
