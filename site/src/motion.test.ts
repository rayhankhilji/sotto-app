import { describe, expect, test } from "bun:test";
import { arms, phrases } from "./geometry.ts";
import { at, cssEasing, MORPH, POP, SNAPPY, settle } from "./spring.ts";

describe("spring", () => {
  test("starts where it is told and comes to rest at the target", () => {
    expect(at(POP, -1, 0, 0)[0]).toBeCloseTo(-1, 6);
    const [d, v] = at(MORPH, -1, 0, 2);
    expect(Math.abs(d)).toBeLessThan(1e-4);
    expect(Math.abs(v)).toBeLessThan(1e-3);
  });

  test("pop overshoots and morph barely does, as in the app", () => {
    const peak = (s: typeof POP) => {
      let m = 0;
      for (let t = 0; t < 1; t += 0.005) m = Math.max(m, 1 + at(s, -1, 0, t)[0]);
      return m;
    };
    expect(peak(POP)).toBeGreaterThan(1.04);
    expect(peak(MORPH)).toBeLessThan(1.02);
  });

  test("velocity is the derivative of displacement, so retargeting mid-flight is smooth", () => {
    const h = 1e-5;
    const t = 0.07;
    const [d1] = at(SNAPPY, -1, 3, t);
    const [d2, v] = at(SNAPPY, -1, 3, t + h);
    expect((d2 - d1) / h).toBeCloseTo(v, 2);
  });

  test("settles within the 450 ms bound and becomes a CSS linear() easing that ends at 1", () => {
    for (const s of [POP, SNAPPY, MORPH]) expect(settle(s, 0.01)).toBeLessThan(0.45);
    const e = cssEasing(POP);
    expect(e.easing.startsWith("linear(0,")).toBe(true);
    expect(e.easing.endsWith(", 1)")).toBe(true);
  });
});

describe("hairpin", () => {
  test("both arms start off the left edge and close on the point", () => {
    const a = arms(800, 600, 500, 750);
    expect(a.upper.startsWith("M-24 500")).toBe(true);
    expect(a.lower.startsWith("M-24 750")).toBe(true);
    expect(a.upper.endsWith("786 597.5")).toBe(true);
    expect(a.lower.endsWith("786 602.5")).toBe(true);
  });

  test("phrases fit one arm and keep every word in order", () => {
    const said =
      "ok so the pool hall scene, the lighting's all wrong, it's kind of flat? I want it like those late night pool halls";
    const list = phrases(said, 40);
    for (const p of list) expect(p.length).toBeLessThanOrEqual(40);
    expect(list.join(" ")).toBe(said);
    expect(list[0]).toBe("ok so the pool hall scene,");
  });
});
