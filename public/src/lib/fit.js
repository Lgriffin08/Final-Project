// Fit score (0-100): how well a candidate word fits the line you're writing.
// Spec: docs/01-use-case-and-scoring.md. Pure module, no I/O.
// Shared by the browser (Rhyme Roulette) and netlify/functions/words.mts.
//
// Changing a weight needs the orchestrator's OK plus updated fixtures
// (tests/unit/fit.test.js) and docs in the same change.

export const WEIGHTS = Object.freeze({
  rhymeQuality: 0.35,
  syllableMatch: 0.25,
  familiarity: 0.2,
  relevance: 0.1,
  posMatch: 0.1,
});

/** rhymeQuality by the Datamuse relation that returned the candidate. */
export const RHYME_QUALITY = Object.freeze({
  rel_rhy: 1.0, // perfect rhyme
  rel_nry: 0.6, // near rhyme
  sl: 0.4, // "sounds like" fallback
});

/** Defaults when Datamuse leaves a field out (doc 01, fit-score skill). */
export const DEFAULTS = Object.freeze({
  syllableMatch: 0.5, // no numSyllables
  familiarity: 0.3, // no f: tag
  posMatch: 0.5, // no POS tag (candidate or target)
});

export const POS_TAGS = Object.freeze(["n", "v", "adj", "adv", "u"]);

const LOG_1001 = Math.log10(1001);

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** Frequency per million from a Datamuse "f:<n>" tag, or null. */
export function parseFrequency(tags) {
  if (!Array.isArray(tags)) return null;
  for (const tag of tags) {
    if (typeof tag === "string" && tag.startsWith("f:")) {
      const f = Number.parseFloat(tag.slice(2));
      if (Number.isFinite(f) && f >= 0) return f;
    }
  }
  return null;
}

/** First (most popular) part-of-speech tag, or null. */
export function firstPos(tags) {
  if (!Array.isArray(tags)) return null;
  for (const tag of tags) {
    if (POS_TAGS.includes(tag)) return tag;
  }
  return null;
}

export function syllableMatch(numSyllables, wanted) {
  if (!Number.isFinite(numSyllables) || !Number.isFinite(wanted)) {
    return DEFAULTS.syllableMatch;
  }
  return Math.max(0, 1 - Math.abs(numSyllables - wanted) / 3);
}

export function familiarity(tags) {
  const f = parseFrequency(tags);
  if (f === null) return DEFAULTS.familiarity;
  return clamp01(Math.log10(f + 1) / LOG_1001);
}

export function relevance(score, maxScore) {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 0;
  }
  return clamp01(score / maxScore);
}

export function posMatch(tags, targetPos) {
  const pos = firstPos(tags);
  if (pos === null || !targetPos) return DEFAULTS.posMatch;
  return pos === targetPos ? 1 : 0.5;
}

/**
 * The five components, each 0..1.
 * @param {{score?:number, numSyllables?:number, tags?:string[]}} candidate Datamuse word object
 * @param {{source:"rel_rhy"|"rel_nry"|"sl", wanted?:number, targetPos?:string|null, maxScore?:number}} ctx
 */
export function fitComponents(candidate, ctx) {
  const rq = RHYME_QUALITY[ctx.source];
  if (rq === undefined) {
    throw new RangeError(`unknown rhyme source: ${ctx.source}`);
  }
  return {
    rhymeQuality: rq,
    syllableMatch: syllableMatch(candidate.numSyllables, ctx.wanted),
    familiarity: familiarity(candidate.tags),
    relevance: relevance(candidate.score, ctx.maxScore),
    posMatch: posMatch(candidate.tags, ctx.targetPos),
  };
}

/** Unrounded fit, 0..100. */
export function fitRaw(candidate, ctx) {
  const c = fitComponents(candidate, ctx);
  let sum = 0;
  for (const key of Object.keys(WEIGHTS)) sum += WEIGHTS[key] * c[key];
  return 100 * sum;
}

/** Fit as a whole number 0..100 (what the badge shows). */
export function fitScore(candidate, ctx) {
  return Math.round(fitRaw(candidate, ctx));
}

/** ≥80 "Strong", 50-79 "Good", <50 "Stretch". */
export function fitLabel(score) {
  if (score >= 80) return "Strong";
  if (score >= 50) return "Good";
  return "Stretch";
}

/**
 * Score one Datamuse result set (all from the same relation) and sort it by
 * fit, ties broken by familiarity. `maxScore` defaults to the set's max.
 * Returns new objects: { word, numSyllables, pos, frequency, source, fit, label }.
 */
export function rankCandidates(candidates, ctx) {
  const list = Array.isArray(candidates) ? candidates : [];
  const maxScore =
    ctx.maxScore ??
    list.reduce((m, c) => (Number.isFinite(c?.score) && c.score > m ? c.score : m), 0);
  return list
    .filter((c) => c && typeof c.word === "string")
    .map((c) => {
      const full = { ...ctx, maxScore };
      const fit = fitScore(c, full);
      return {
        word: c.word,
        numSyllables: Number.isFinite(c.numSyllables) ? c.numSyllables : null,
        pos: firstPos(c.tags),
        frequency: parseFrequency(c.tags),
        source: ctx.source,
        fit,
        label: fitLabel(fit),
        _fam: familiarity(c.tags),
      };
    })
    .sort((a, b) => b.fit - a.fit || b._fam - a._fam)
    .map(({ _fam, ...rest }) => rest);
}
