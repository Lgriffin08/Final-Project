// Syllable counting for lyric lines. Pure module, no I/O.
// Datamuse counts (looked up through /api/words and cached) win; the local
// heuristic is the offline fallback and is always marked "estimated".
// Rules (doc 01 / backlog A4): ignore punctuation, hyphenated words count as
// separate words, a line's count is the sum of its words.

/**
 * Split a lyric line into lowercase words. Punctuation and digits are
 * dropped, apostrophes inside words are kept ("don't"), hyphens and dashes
 * split words ("heart-shaped" -> "heart", "shaped").
 */
export function splitWords(line) {
  if (typeof line !== "string") return [];
  return line
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'") // curly apostrophes
    .split(/[\s\-‐-―/]+/) // whitespace, hyphens, dashes, slashes
    .map((w) => w.replace(/[^a-z']/g, "").replace(/^'+|'+$/g, ""))
    .filter((w) => /[a-z]/.test(w));
}

/**
 * Heuristic syllable count for one English word. Best effort: English
 * spelling is irregular, so treat the result as an estimate.
 */
export function estimateSyllables(word) {
  let w = String(word ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;

  // Endings that don't add a syllable.
  if (/ed$/.test(w) && !/[td]ed$/.test(w)) {
    w = w.slice(0, -2); // baked, loved, played
  } else if (/es$/.test(w) && !/(?:[sxz]|ch|sh|[cg])es$/.test(w)) {
    w = w.slice(0, -2); // makes, times (but boxes, wishes, changes keep it)
  } else if (/e$/.test(w) && !/(?:[^aeiouy]le|ee|ye)$/.test(w)) {
    w = w.slice(0, -1); // love, fire, time (but table, free keep it)
  }
  // Leading consonant y: young, yellow.
  w = w.replace(/^y(?=[aeiou])/, "");

  const groups = w.match(/[aeiouy]+/g);
  let n = groups ? groups.length : 0;

  // Vowel pairs that are usually two syllables: lion, piano, radio
  // (but not -tion, -sion, -cial, -cious, -tial).
  const split = w.match(/[^cts]i[ao]/g);
  if (split) n += split.length;

  return Math.max(1, n);
}

/**
 * Count a line's syllables.
 * @param {string} line
 * @param {(word:string)=>number|undefined|null} [lookup] cached Datamuse counts
 * @returns {{ total:number, estimated:boolean, words:{word:string,count:number,estimated:boolean}[] }}
 */
export function countLineSyllables(line, lookup) {
  const words = splitWords(line).map((word) => {
    const known = typeof lookup === "function" ? lookup(word) : undefined;
    if (Number.isInteger(known) && known > 0) {
      return { word, count: known, estimated: false };
    }
    return { word, count: estimateSyllables(word), estimated: true };
  });
  return {
    total: words.reduce((sum, w) => sum + w.count, 0),
    estimated: words.some((w) => w.estimated),
    words,
  };
}
