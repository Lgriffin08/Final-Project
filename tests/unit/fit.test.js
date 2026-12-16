import { describe, it, expect } from "vitest";
import {
  WEIGHTS,
  fitComponents,
  fitRaw,
  fitScore,
  fitLabel,
  familiarity,
  syllableMatch,
  posMatch,
  relevance,
  parseFrequency,
  firstPos,
  rankCandidates,
} from "../../public/src/lib/fit.js";

// Doc 01 fixtures: live rel_rhy=heart&md=fsp response, 2026-12-16.
const PART = { word: "part", score: 23055, numSyllables: 1, tags: ["n", "v", "adj", "adv", "f:382.256420"] };
const IMPART = { word: "impart", score: 63035, numSyllables: 2, tags: ["v", "f:2.140931"] };
const HEART_CTX = { source: "rel_rhy", wanted: 1, targetPos: "n", maxScore: 63035 };

describe("fit score fixtures (must stay green)", () => {
  it('"part" for target "heart" scores about 91, Strong', () => {
    expect(fitRaw(PART, HEART_CTX)).toBeCloseTo(90.9, 0);
    expect(fitScore(PART, HEART_CTX)).toBe(91);
    expect(fitLabel(fitScore(PART, HEART_CTX))).toBe("Strong");
  });

  it('"impart" for target "heart" scores about 70, Good', () => {
    expect(fitRaw(IMPART, HEART_CTX)).toBeCloseTo(70.0, 0);
    expect(fitScore(IMPART, HEART_CTX)).toBe(70);
    expect(fitLabel(fitScore(IMPART, HEART_CTX))).toBe("Good");
  });

  it("components match the worked example", () => {
    const p = fitComponents(PART, HEART_CTX);
    expect(p.rhymeQuality).toBe(1);
    expect(p.syllableMatch).toBe(1);
    expect(p.familiarity).toBeCloseTo(0.86, 2);
    expect(p.relevance).toBeCloseTo(0.37, 2);
    expect(p.posMatch).toBe(1);
    const i = fitComponents(IMPART, HEART_CTX);
    expect(i.syllableMatch).toBeCloseTo(0.67, 2);
    expect(i.familiarity).toBeCloseTo(0.17, 2);
    expect(i.relevance).toBe(1);
    expect(i.posMatch).toBe(0.5);
  });

  it("the familiar one-syllable word beats the API's top result", () => {
    const ranked = rankCandidates([IMPART, PART], { source: "rel_rhy", wanted: 1, targetPos: "n" });
    expect(ranked.map((r) => r.word)).toEqual(["part", "impart"]);
    expect(ranked[0]).toMatchObject({ fit: 91, label: "Strong", source: "rel_rhy", pos: "n", numSyllables: 1 });
  });

  it("weights are the documented ones and sum to 1", () => {
    expect(WEIGHTS).toEqual({ rhymeQuality: 0.35, syllableMatch: 0.25, familiarity: 0.2, relevance: 0.1, posMatch: 0.1 });
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });
});

describe("components", () => {
  it("rhymeQuality by source", () => {
    expect(fitComponents(PART, { ...HEART_CTX, source: "rel_nry" }).rhymeQuality).toBe(0.6);
    expect(fitComponents(PART, { ...HEART_CTX, source: "sl" }).rhymeQuality).toBe(0.4);
    expect(() => fitComponents(PART, { ...HEART_CTX, source: "ml" })).toThrow(RangeError);
  });

  it("syllableMatch", () => {
    expect(syllableMatch(1, 1)).toBe(1);
    expect(syllableMatch(3, 1)).toBeCloseTo(1 / 3, 10);
    expect(syllableMatch(4, 1)).toBe(0);
    expect(syllableMatch(8, 1)).toBe(0);
    expect(syllableMatch(undefined, 1)).toBe(0.5);
    expect(syllableMatch(2, undefined)).toBe(0.5);
  });

  it("familiarity: log scale, clamped, default 0.3", () => {
    expect(familiarity(["f:0"])).toBe(0);
    expect(familiarity(["f:1000"])).toBeCloseTo(1, 10);
    expect(familiarity(["f:50000"])).toBe(1);
    expect(familiarity(["n"])).toBe(0.3);
    expect(familiarity(undefined)).toBe(0.3);
    expect(familiarity(["f:abc"])).toBe(0.3);
  });

  it("relevance normalizes within the set", () => {
    expect(relevance(50, 100)).toBe(0.5);
    expect(relevance(undefined, 100)).toBe(0);
    expect(relevance(10, 0)).toBe(0);
  });

  it("posMatch uses the first POS tag; default 0.5", () => {
    expect(posMatch(["n", "v"], "n")).toBe(1);
    expect(posMatch(["v", "n"], "n")).toBe(0.5);
    expect(posMatch(["f:3.2"], "n")).toBe(0.5);
    expect(posMatch(["n"], null)).toBe(0.5);
  });

  it("tag parsing ignores pron:, query and f: when looking for POS", () => {
    expect(firstPos(["query", "pron:HH AA1 R T ", "f:3", "adj"])).toBe("adj");
    expect(parseFrequency(["n", "f:382.256420"])).toBeCloseTo(382.25642, 5);
    expect(parseFrequency([])).toBeNull();
  });

  it("missing everything still yields a sane score", () => {
    // 0.35*0.4 + 0.25*0.5 + 0.2*0.3 + 0.1*0 + 0.1*0.5 = 0.375
    expect(fitScore({ word: "x" }, { source: "sl" })).toBe(38);
  });
});

describe("labels", () => {
  it.each([
    [100, "Strong"],
    [80, "Strong"],
    [79, "Good"],
    [50, "Good"],
    [49, "Stretch"],
    [0, "Stretch"],
  ])("%i is %s", (score, label) => expect(fitLabel(score)).toBe(label));
});

describe("rankCandidates", () => {
  it("breaks ties by familiarity", () => {
    // Same rounded fit; b is slightly more familiar.
    const a = { word: "a", score: 100, numSyllables: 1, tags: ["n", "f:1"] };
    const b = { word: "b", score: 100, numSyllables: 1, tags: ["n", "f:1.05"] };
    const r = rankCandidates([a, b], { source: "rel_rhy", wanted: 1, targetPos: "n" });
    expect(r[0].fit).toBe(r[1].fit);
    expect(r[0].word).toBe("b");
  });

  it("skips malformed entries and handles empty input", () => {
    expect(rankCandidates([], { source: "rel_rhy" })).toEqual([]);
    expect(rankCandidates(null, { source: "rel_rhy" })).toEqual([]);
    expect(rankCandidates([null, { score: 3 }, { word: "ok" }], { source: "sl" }).map((r) => r.word)).toEqual(["ok"]);
  });
});
