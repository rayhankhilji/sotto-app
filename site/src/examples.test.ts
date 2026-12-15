import { describe, expect, test } from "bun:test";
import data from "./data/examples.json";
import source from "./data/source.json";
import { fidelitySummary, keptSpans, parseExamples, segments } from "./examples.ts";
import { esc } from "./render.ts";
import type { TermUse } from "./types.ts";

const term = (t: string): TermUse => ({ term: t, entryId: "test/term", settles: "s" });

describe("site examples", () => {
  test("parse, and every prompt example renders for all four agents with fidelity intact", () => {
    const examples = parseExamples(data);
    expect(examples.length).toBeGreaterThanOrEqual(3);
    expect(examples.some((e) => e.kind === "question")).toBe(true);
    for (const e of examples) {
      if (e.kind !== "prompt") continue;
      for (const agent of ["claude-code", "codex", "cursor", "gemini-cli"]) {
        expect(e.renders[agent]?.prompt.length ?? 0).toBeGreaterThan(0);
        expect(fidelitySummary(e, agent).ok).toBe(true);
      }
    }
  });

  test("say which model produced them", () => {
    expect(source.label.length).toBeGreaterThan(0);
    expect(source.coreCommit).toMatch(/^[0-9a-f]{7,}$/);
  });

  test("parseExamples rejects malformed input at the boundary", () => {
    expect(() => parseExamples({})).toThrow();
    expect(() => parseExamples([{ id: "x" }])).toThrow();
  });
});

describe("segments", () => {
  test("highlights the first occurrence, case-insensitively, keeping the prompt's casing", () => {
    const s = segments("- Frame budget: cap it. frame budget again", [term("frame budget")]);
    expect(s.map((x) => x.text)).toEqual(["- ", "Frame budget", ": cap it. frame budget again"]);
    expect(s[1]?.term?.term).toBe("frame budget");
  });

  test("leaves text alone when the term is absent", () => {
    expect(segments("plain", [term("coyote time")])).toEqual([{ text: "plain" }]);
  });
});

describe("keptSpans", () => {
  test("finds phrases in order and skips up to two filler words", () => {
    const u = "the felt should kind of glow green";
    const [span] = keptSpans(u, ["the felt should glow green"]);
    expect(span && u.slice(...span)).toBe(u);
  });

  test("does not match across real words", () => {
    expect(keptSpans("the felt definitely should glow", ["the felt should glow"])).toEqual([]);
  });
});

test("esc escapes HTML-significant characters", () => {
  expect(esc(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});
