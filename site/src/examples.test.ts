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
  test("underlines runs of four or more of the user's words that the prompt repeats verbatim", () => {
    const u = "ok so the felt should glow green, um, and it's late";
    const spans = keptSpans(u, "Make the felt should glow green under the lamps.");
    expect(spans.map((s) => u.slice(...s))).toEqual(["the felt should glow green"]);
  });

  test("ignores case, punctuation and curly apostrophes, and skips runs shorter than four words", () => {
    expect(keptSpans("It’s Way Too Bright", "it's way too bright.").length).toBe(1);
    expect(keptSpans("way too bright", "way too bright")).toEqual([]);
  });
});

test("esc escapes HTML-significant characters", () => {
  expect(esc(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});

describe("the retarget example", () => {
  test("is real core output: four different renders of one intent, fidelity intact, terms visible", async () => {
    const { parseRetarget } = await import("./examples.ts");
    const r = parseRetarget((await import("./data/retarget.json")).default);
    const prompts = Object.values(r.renders).map((x) => x.prompt);
    expect(new Set(prompts).size).toBe(4);
    for (const x of Object.values(r.renders)) {
      expect(x.fidelity.specificsPreserved).toBe(true);
      expect(x.fidelity.untracedClaims).toEqual([]);
      for (const t of r.terms) expect(segments(x.prompt, [t]).some((s) => s.term)).toBe(true);
    }
  });

  test("segments matches a lexicon term without its aside", () => {
    const s = segments("a seamless looping problem", [term("seamless (gapless) looping")]);
    expect(s.map((x) => x.text)).toEqual(["a ", "seamless looping", " problem"]);
  });
});
