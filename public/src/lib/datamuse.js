// Client for Hookline's own /api/words function.
// The browser NEVER calls Datamuse directly (CSP connect-src 'self').
// Caching: canonical URLs (sorted params, lowercase word) so the CDN and
// the service worker share entries, plus an in-memory LRU of ~100 lookups.

export const ENDPOINT = "/api/words";
export const MIN_CHARS = 2;
export const DEBOUNCE_MS = 300;
export const MAX_TOPICS = 5;

/** Small LRU on top of Map's insertion order. */
export class LRU {
  constructor(limit = 100) {
    this.limit = limit;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }
  has(key) {
    return this.map.has(key);
  }
  set(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.limit) this.map.delete(this.map.keys().next().value);
    return this;
  }
  get size() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
}

/** Split theme input into at most 5 lowercase words. */
export function parseTopics(input) {
  const all = String(input ?? "")
    .toLowerCase()
    .split(/[,\s]+/)
    .map((t) => t.replace(/[^a-z'-]/g, ""))
    .filter(Boolean);
  return { topics: all.slice(0, MAX_TOPICS), truncated: all.length > MAX_TOPICS };
}

/**
 * Canonical /api/words URL. Keys sorted, word trimmed and lowercased,
 * empty values dropped, so equal queries share one cache entry.
 * @param {{mode?:string, word:string, syllables?:number, max?:number, topics?:string[]|string}} params
 */
export function buildWordsUrl(params) {
  const out = {};
  out.mode = params.mode ?? "rhyme";
  out.word = String(params.word ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  if (params.syllables != null && params.syllables !== "") out.syllables = String(params.syllables);
  if (params.max != null && params.max !== "") out.max = String(Math.min(Number(params.max), 100));
  const topics = Array.isArray(params.topics) ? params.topics : parseTopics(params.topics).topics;
  if (topics.length) out.topics = topics.slice(0, MAX_TOPICS).map((t) => t.toLowerCase()).join(",");
  const qs = new URLSearchParams(Object.keys(out).sort().map((k) => [k, out[k]]));
  return `${ENDPOINT}?${qs}`;
}

export class WordsError extends Error {
  /** @param {"offline"|"invalid"|"upstream"|"rate_limited"|"http"} kind */
  constructor(kind, status = 0) {
    super(kind === "offline" ? "You're offline. Recent words still work" : `words request failed: ${kind}`);
    this.kind = kind;
    this.status = status;
  }
}

/**
 * Create a client. `fetchImpl` and `cache` are injectable for tests.
 */
export function createWordsClient({ fetchImpl = (...a) => globalThis.fetch(...a), cache = new LRU(100) } = {}) {
  const inflight = new Map();

  async function getWords(params, { signal } = {}) {
    const url = buildWordsUrl(params);
    if (cache.has(url)) return cache.get(url);
    if (inflight.has(url)) return inflight.get(url);

    const p = (async () => {
      let res;
      try {
        res = await fetchImpl(url, { headers: { Accept: "application/json" }, signal });
      } catch (err) {
        if (err?.name === "AbortError") throw err;
        throw new WordsError("offline");
      }
      if (!res.ok) {
        const kind =
          res.status === 400 ? "invalid" : res.status === 429 ? "rate_limited" : res.status === 502 ? "upstream" : "http";
        throw new WordsError(kind, res.status);
      }
      const data = await res.json();
      cache.set(url, data);
      return data;
    })();
    inflight.set(url, p);
    try {
      return await p;
    } finally {
      inflight.delete(url);
    }
  }

  /**
   * Perfect rhymes first, then near rhymes (backlog A1). Returns null when
   * the word is shorter than MIN_CHARS (don't query).
   */
  async function findRhymes(word, { syllables, topics, max, signal } = {}) {
    if (String(word ?? "").trim().length < MIN_CHARS) return null;
    const common = { word, syllables, topics, max };
    const [perfect, near] = await Promise.all([
      getWords({ ...common, mode: "rhyme" }, { signal }),
      getWords({ ...common, mode: "near" }, { signal }),
    ]);
    const seen = new Set(perfect.results.map((r) => r.word));
    return {
      word: perfect.word,
      wanted: perfect.wanted,
      fallback: perfect.fallback,
      perfect: perfect.results,
      near: near.results.filter((r) => !seen.has(r.word)),
      attribution: perfect.attribution,
    };
  }

  /** Datamuse syllable count for one word, or null. Cached. */
  async function lookupSyllables(word, { signal } = {}) {
    const data = await getWords({ mode: "lookup", word }, { signal });
    return Number.isInteger(data.numSyllables) ? data.numSyllables : null;
  }

  /** Synchronous cache peek, for countLineSyllables(line, lookup). */
  function cachedSyllables(word) {
    const data = cache.get(buildWordsUrl({ mode: "lookup", word }));
    return data && Number.isInteger(data.numSyllables) ? data.numSyllables : undefined;
  }

  return { getWords, findRhymes, lookupSyllables, cachedSyllables, cache };
}

/** Trailing-edge debounce; `.cancel()` drops a pending call. */
export function debounce(fn, ms = DEBOUNCE_MS) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

/** Default shared client for the app. */
export const words = createWordsClient();
