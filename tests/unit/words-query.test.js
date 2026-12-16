import { describe, it, expect } from "vitest";
import { parseQuery, rhymeSuffix, QueryError, MAX_RESULTS } from "../../netlify/functions/words.mts";

const q = (s) => parseQuery(new URLSearchParams(s));
const field = (s) => {
  try {
    q(s);
  } catch (e) {
    if (e instanceof QueryError) return e.field;
    throw e;
  }
  return null;
};

describe("parseQuery: valid input", () => {
  it("defaults mode=rhyme, max=50, no syllables, no topics", () => {
    expect(q("word=heart")).toEqual({ mode: "rhyme", word: "heart", syllables: null, max: 50, topics: [] });
  });
  it("normalizes the word (trim, lowercase, collapse spaces)", () => {
    expect(q("word=%20%20Change%20%20Of%20Heart%20").word).toBe("change of heart");
  });
  it("accepts apostrophes and hyphens", () => {
    expect(q("word=rock-n-roll").word).toBe("rock-n-roll");
    expect(q("word=lovin'").word).toBe("lovin'");
  });
  it.each(["rhyme", "near", "sounds", "means", "lookup", "RHYME"])("accepts mode %s", (mode) => {
    expect(q(`mode=${mode}&word=heart`).mode).toBe(mode.toLowerCase());
  });
  it("accepts syllables 1..8", () => {
    expect(q("word=heart&syllables=1").syllables).toBe(1);
    expect(q("word=heart&syllables=8").syllables).toBe(8);
  });
  it("caps max at 100", () => {
    expect(q("word=heart&max=500").max).toBe(MAX_RESULTS);
    expect(q("word=heart&max=100").max).toBe(100);
    expect(q("word=heart&max=7").max).toBe(7);
  });
  it("normalizes topics and keeps at most 5", () => {
    expect(q("word=heart&topics=Summer,%20heartbreak").topics).toEqual(["summer", "heartbreak"]);
    expect(q("word=heart&topics=a,b,c,d,e,f,g").topics).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("40-character word is allowed", () => {
    expect(q(`word=${"a".repeat(40)}`).word).toHaveLength(40);
  });
});

describe("parseQuery: rejected input", () => {
  it.each([
    ["word=heart&rel_rhy=heart", "unknown_param"],
    ["word=heart&callback=x", "unknown_param"],
    ["word=heart&v=es", "unknown_param"],
    ["word=heart&word=art", "word"],
    ["mode=rhyme", "word"],
    ["word=", "word"],
    ["word=%20%20", "word"],
    [`word=${"a".repeat(41)}`, "word"],
    ["word=heart1", "word"],
    ["word=he%26art", "word"],
    ["word=%3Cscript%3E", "word"],
    ["word=caf%C3%A9", "word"],
    ["word='heart", "word"],
    ["word=heart&mode=spell", "mode"],
    ["word=heart&syllables=0", "syllables"],
    ["word=heart&syllables=9", "syllables"],
    ["word=heart&syllables=1.5", "syllables"],
    ["word=heart&syllables=-1", "syllables"],
    ["word=heart&syllables=abc", "syllables"],
    ["word=heart&max=0", "max"],
    ["word=heart&max=-5", "max"],
    ["word=heart&max=ten", "max"],
    ["word=heart&max=1e3", "max"],
    ["word=heart&topics=sun%2Crain%3B", "topics"],
    [`word=heart&topics=${"a,".repeat(130)}`, "topics"],
  ])("%s -> 400 on %s", (s, f) => expect(field(s)).toBe(f));
});

describe("rhymeSuffix (sl fallback)", () => {
  it.each([
    ["heart", "art"],
    ["time", "ime"],
    ["love", "ove"],
    ["night", "ight"],
    ["change of heart", "art"],
    ["go", null],
    ["a", null],
  ])("%s -> %s", (w, s) => expect(rhymeSuffix(w)).toBe(s));
});
