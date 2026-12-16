// GET /api/words: the only path from Hookline to Datamuse.
// Validates a small Hookline query, calls Datamuse server-side, scores the
// candidates with the shared Fit module and returns CDN-cacheable JSON.
// Spec: docs/01-use-case-and-scoring.md, docs/03-architecture.md, backlog A2.
import type { Config, Context } from "@netlify/functions";
import { rankCandidates, firstPos } from "../../public/src/lib/fit.js";

const DATAMUSE_WORDS = "https://api.datamuse.com/words";
const UPSTREAM_TIMEOUT_MS = 8000;

export const MAX_RESULTS = 100;
export const DEFAULT_RESULTS = 50;
export const MAX_TOPICS = 5;

/** Hookline query parameters. Anything else is a 400. */
export const ALLOWED_PARAMS = ["mode", "word", "syllables", "max", "topics"] as const;
export const MODES = ["rhyme", "near", "sounds", "means", "lookup"] as const;
type Mode = (typeof MODES)[number];

/** Datamuse parameters this function may ever send (doc 03 allow-list). */
export const DATAMUSE_PARAMS = ["rel_rhy", "rel_nry", "sl", "sp", "ml", "topics", "md", "max", "qe"];

const WORD_RE = /^[a-z][a-z' -]*$/;

export const ATTRIBUTION = Object.freeze({
  text: "Word data from the Datamuse API",
  url: "https://www.datamuse.com/api/",
});

export const CACHE_OK = {
  "Cache-Control": "public, max-age=86400",
  "Netlify-CDN-Cache-Control": "public, s-maxage=604800",
  "Netlify-Vary": "query=mode|word|syllables|max|topics",
};
// Fallback results may reflect a temporary upstream gap: cache them briefly.
export const CACHE_FALLBACK = {
  "Cache-Control": "public, max-age=3600",
  "Netlify-CDN-Cache-Control": "public, s-maxage=3600",
  "Netlify-Vary": CACHE_OK["Netlify-Vary"],
};
const NO_STORE = { "Cache-Control": "no-store" };

export type WordsQuery = {
  mode: Mode;
  word: string;
  syllables: number | null;
  max: number;
  topics: string[];
};

export class QueryError extends Error {
  constructor(public field: string) {
    super(`invalid ${field}`);
  }
}

function normalizeWord(raw: string, field: string): string {
  const w = raw.trim().replace(/\s+/g, " ").toLowerCase();
  if (w.length === 0 || w.length > 40 || !WORD_RE.test(w)) throw new QueryError(field);
  return w;
}

/** Validate and normalize the query. Throws QueryError. */
export function parseQuery(params: URLSearchParams): WordsQuery {
  const seen = new Set<string>();
  for (const key of params.keys()) {
    if (!(ALLOWED_PARAMS as readonly string[]).includes(key)) throw new QueryError("unknown_param");
    if (seen.has(key)) throw new QueryError(key);
    seen.add(key);
  }

  const mode = (params.get("mode") ?? "rhyme").trim().toLowerCase();
  if (!(MODES as readonly string[]).includes(mode)) throw new QueryError("mode");

  const rawWord = params.get("word");
  if (rawWord === null) throw new QueryError("word");
  const word = normalizeWord(rawWord, "word");

  let syllables: number | null = null;
  const rawSyl = params.get("syllables");
  if (rawSyl !== null && rawSyl !== "") {
    if (!/^\d{1,2}$/.test(rawSyl)) throw new QueryError("syllables");
    syllables = Number(rawSyl);
    if (syllables < 1 || syllables > 8) throw new QueryError("syllables");
  }

  let max = DEFAULT_RESULTS;
  const rawMax = params.get("max");
  if (rawMax !== null && rawMax !== "") {
    if (!/^\d{1,6}$/.test(rawMax)) throw new QueryError("max");
    max = Number(rawMax);
    if (max < 1) throw new QueryError("max");
    max = Math.min(max, MAX_RESULTS);
  }

  let topics: string[] = [];
  const rawTopics = params.get("topics");
  if (rawTopics !== null && rawTopics.trim() !== "") {
    if (rawTopics.length > 250) throw new QueryError("topics");
    topics = rawTopics
      .split(/[,\s]+/)
      .filter(Boolean)
      .slice(0, MAX_TOPICS)
      .map((t) => normalizeWord(t, "topics"));
  }

  return { mode: mode as Mode, word, syllables, max, topics };
}

/**
 * Spelling suffix for the sl fallback: from the last vowel to the end,
 * ignoring a silent final "e" ("heart" -> "art", "time" -> "ime").
 * Returns null when no useful suffix exists.
 */
export function rhymeSuffix(word: string): string | null {
  const w = word.toLowerCase().split(" ").pop()!.replace(/[^a-z]/g, "");
  if (w.length < 3) return null;
  const stem = /[^aeiouy]e$/.test(w) ? w.slice(0, -1) : w;
  for (let i = stem.length - 1; i >= 0; i--) {
    if ("aeiouy".includes(stem[i])) {
      // Last vowel letter onward, final e kept: "heart" -> "art" (doc 01).
      const suffix = w.slice(i);
      return suffix.length >= 2 && suffix.length < w.length ? suffix : null;
    }
  }
  return null;
}

/**
 * The key's transport (header or query parameter) is not documented yet
 * (doc 01, checked 2026-12-16), so it is deliberately NOT sent: guessing
 * could leak it into upstream logs under the wrong name. When Datamuse
 * issues the key, add it here, in this one place, per their docs.
 */
function withApiKey(url: URL, headers: Headers): void {
  const key = process.env.DATAMUSE_API_KEY;
  if (!key) return;
  // TODO(Feb 1 2027): apply `key` per Datamuse's documented scheme.
  void url;
  void headers;
}

type DatamuseWord = { word: string; score?: number; numSyllables?: number; tags?: string[] };

class UpstreamError extends Error {}

async function datamuse(query: Record<string, string>): Promise<DatamuseWord[]> {
  const url = new URL(DATAMUSE_WORDS);
  for (const [k, v] of Object.entries(query)) {
    if (!DATAMUSE_PARAMS.includes(k)) throw new Error(`param not allow-listed: ${k}`);
    url.searchParams.set(k, v);
  }
  const headers = new Headers({ Accept: "application/json" });
  withApiKey(url, headers);
  let res: Response;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
  } catch (err) {
    throw new UpstreamError(`fetch failed: ${(err as Error).name}`);
  }
  if (!res.ok) throw new UpstreamError(`status ${res.status}`);
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new UpstreamError("invalid json");
  }
  if (!Array.isArray(data)) throw new UpstreamError("not an array");
  return data.filter(
    (d): d is DatamuseWord => !!d && typeof d === "object" && typeof (d as DatamuseWord).word === "string",
  );
}

/** Target word's syllables and POS: /words?sp=WORD&qe=sp&md=sp&max=1. */
async function lookupTarget(word: string): Promise<{ numSyllables: number | null; pos: string | null }> {
  const [hit] = await datamuse({ sp: word, qe: "sp", md: "sp", max: "1" });
  if (!hit || hit.word.toLowerCase() !== word) return { numSyllables: null, pos: null };
  return {
    numSyllables: Number.isFinite(hit.numSyllables) ? hit.numSyllables! : null,
    pos: firstPos(hit.tags),
  };
}

const notSelf = (word: string) => (d: DatamuseWord) => d.word.toLowerCase() !== word;

async function handle(q: WordsQuery) {
  const base = { md: "fsp", max: String(q.max), ...(q.topics.length ? { topics: q.topics.join(",") } : {}) };

  if (q.mode === "lookup") {
    const t = await lookupTarget(q.word);
    return { body: { mode: q.mode, word: q.word, numSyllables: t.numSyllables, attribution: ATTRIBUTION }, fallback: false };
  }

  if (q.mode === "means") {
    const [t, raw] = await Promise.all([lookupTarget(q.word), datamuse({ ml: q.word, ...base })]);
    const wanted = q.syllables ?? t.numSyllables;
    const results = raw.filter(notSelf(q.word)).map((d) => ({
      word: d.word,
      numSyllables: Number.isFinite(d.numSyllables) ? d.numSyllables! : null,
      pos: firstPos(d.tags),
      source: "ml",
      fit: null,
      label: null,
      sameSyllables: wanted !== null && d.numSyllables === wanted,
    }));
    // Same syllable count first (Word Swap), Datamuse order otherwise.
    results.sort((a, b) => Number(b.sameSyllables) - Number(a.sameSyllables));
    return {
      body: { mode: q.mode, word: q.word, wanted, targetPos: t.pos, fallback: false, results, attribution: ATTRIBUTION },
      fallback: false,
    };
  }

  const relation = q.mode === "rhyme" ? "rel_rhy" : q.mode === "near" ? "rel_nry" : "sl";
  const [t, first] = await Promise.all([lookupTarget(q.word), datamuse({ [relation]: q.word, ...base })]);
  let raw = first.filter(notSelf(q.word));
  let source: "rel_rhy" | "rel_nry" | "sl" = relation;
  let fallback = false;

  // rel_rhy / rel_nry are undocumented: on [] fall back to sl + suffix, then sl.
  if (raw.length === 0 && relation !== "sl") {
    fallback = true;
    source = "sl";
    const suffix = rhymeSuffix(q.word);
    if (suffix) raw = (await datamuse({ sl: q.word, sp: `*${suffix}`, ...base })).filter(notSelf(q.word));
    if (raw.length === 0) raw = (await datamuse({ sl: q.word, ...base })).filter(notSelf(q.word));
  }

  const wanted = q.syllables ?? t.numSyllables;
  const results = rankCandidates(raw, { source, wanted: wanted ?? undefined, targetPos: t.pos });
  return {
    body: { mode: q.mode, word: q.word, wanted, targetPos: t.pos, fallback, results, attribution: ATTRIBUTION },
    fallback,
  };
}

export default async (req: Request, _context: Context): Promise<Response> => {
  if (req.method !== "GET") {
    return Response.json({ error: "method_not_allowed" }, { status: 405, headers: { ...NO_STORE, Allow: "GET" } });
  }

  let q: WordsQuery;
  try {
    q = parseQuery(new URL(req.url).searchParams);
  } catch (err) {
    const field = err instanceof QueryError ? err.field : "query";
    return Response.json({ error: "invalid_query", field }, { status: 400, headers: NO_STORE });
  }

  try {
    const { body, fallback } = await handle(q);
    return Response.json(body, { status: 200, headers: fallback ? CACHE_FALLBACK : CACHE_OK });
  } catch (err) {
    // Log the class of failure only: no URL (it could carry a key later).
    console.error("words: upstream failure:", err instanceof UpstreamError ? err.message : "internal");
    return Response.json({ error: "upstream_unavailable" }, { status: 502, headers: NO_STORE });
  }
};

export const config: Config = {
  path: "/api/words",
  method: "GET",
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
