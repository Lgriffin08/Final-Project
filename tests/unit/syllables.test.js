import { describe, it, expect } from "vitest";
import { splitWords, estimateSyllables, countLineSyllables } from "../../public/src/lib/syllables.js";

describe("estimateSyllables (offline heuristic)", () => {
  it.each([
    ["heart", 1], ["part", 1], ["impart", 2], ["love", 1], ["time", 1], ["fire", 1],
    ["free", 1], ["table", 2], ["little", 2], ["music", 2], ["hello", 2], ["beautiful", 3],
    ["songwriter", 3], ["syllable", 3], ["baked", 1], ["played", 1], ["wanted", 2],
    ["needed", 2], ["makes", 1], ["boxes", 2], ["wishes", 2], ["changes", 2], ["places", 2],
    ["young", 1], ["yellow", 2], ["lion", 2], ["piano", 3], ["radio", 3], ["nation", 2],
    ["social", 2], ["the", 1], ["a", 1], ["i", 1], ["don't", 1], ["heart's", 1], ["lovin'", 2],
  ])("%s -> %i", (word, n) => expect(estimateSyllables(word)).toBe(n));

  it("returns 0 for no letters", () => {
    expect(estimateSyllables("")).toBe(0);
    expect(estimateSyllables("123")).toBe(0);
    expect(estimateSyllables(undefined)).toBe(0);
  });
});

describe("splitWords", () => {
  it("ignores punctuation and keeps inner apostrophes", () => {
    expect(splitWords("Hello, world! Don't stop... (ever)")).toEqual(["hello", "world", "don't", "stop", "ever"]);
  });
  it("splits hyphenated words and dashes", () => {
    expect(splitWords("heart-shaped box—tonight")).toEqual(["heart", "shaped", "box", "tonight"]);
  });
  it("normalizes curly apostrophes and drops edge quotes", () => {
    expect(splitWords("I’m 'here'")).toEqual(["i'm", "here"]);
  });
  it("handles empty and non-string input", () => {
    expect(splitWords("")).toEqual([]);
    expect(splitWords("  ?! 42 ")).toEqual([]);
    expect(splitWords(null)).toEqual([]);
  });
});

describe("countLineSyllables", () => {
  it("sums per-word heuristic counts and marks the result estimated", () => {
    const r = countLineSyllables("You broke my heart, a little piano!");
    // you 1, broke 1, my 1, heart 1, a 1, little 2, piano 3
    expect(r.total).toBe(10);
    expect(r.estimated).toBe(true);
  });

  it("counts hyphenated parts separately", () => {
    expect(countLineSyllables("heart-shaped").total).toBe(2);
  });

  it("prefers cached Datamuse counts; not estimated when all are known", () => {
    const known = { every: 3, heart: 1 };
    const r = countLineSyllables("Every heart", (w) => known[w]);
    expect(r).toEqual({
      total: 4,
      estimated: false,
      words: [
        { word: "every", count: 3, estimated: false },
        { word: "heart", count: 1, estimated: false },
      ],
    });
  });

  it("falls back to the heuristic for unknown or invalid lookups", () => {
    const r = countLineSyllables("rhythm heart", (w) => (w === "rhythm" ? 2 : 0));
    expect(r.total).toBe(3);
    expect(r.estimated).toBe(true);
    expect(r.words[1]).toEqual({ word: "heart", count: 1, estimated: true });
  });

  it("empty line is 0 and not estimated", () => {
    expect(countLineSyllables("...")).toEqual({ total: 0, estimated: false, words: [] });
  });
});
