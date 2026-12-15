/**
 * A damped spring with SwiftUI's parameters (response in seconds, damping fraction), so the site moves like
 * the app (design/DIRECTION-v2.md). Pure maths here; main.ts drives it from requestAnimationFrame, and the
 * build turns the same curves into CSS linear() easings.
 */
export interface Spring {
  response: number;
  damping: number;
}

export const POP: Spring = { response: 0.3, damping: 0.68 };
export const SNAPPY: Spring = { response: 0.26, damping: 0.8 };
export const MORPH: Spring = { response: 0.42, damping: 0.84 };

/**
 * Displacement and velocity t seconds after release, for a spring that starts at displacement d0 (from its
 * rest point) with velocity v0. Unit mass: stiffness (2π/response)², damping 4π·fraction/response.
 */
export function at(s: Spring, d0: number, v0: number, t: number): [number, number] {
  const w = (2 * Math.PI) / s.response;
  const z = Math.min(s.damping, 1);
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z);
    const e = Math.exp(-z * w * t);
    const b = (v0 + z * w * d0) / wd;
    const c = Math.cos(wd * t);
    const sn = Math.sin(wd * t);
    return [e * (d0 * c + b * sn), e * ((b * wd - z * w * d0) * c - (d0 * wd + z * w * b) * sn)];
  }
  const e = Math.exp(-w * t);
  const b = v0 + w * d0;
  return [e * (d0 + b * t), e * (b - w * (d0 + b * t))];
}

/** Seconds until a unit step stays within `eps` of rest. */
export function settle(s: Spring, eps = 0.001): number {
  let last = 0;
  for (let t = 0; t < 3; t += 1 / 240) {
    const [d, v] = at(s, -1, 0, t);
    if (Math.abs(d) > eps || Math.abs(v) > eps * 10) last = t;
  }
  return last;
}

/** The unit step response as a CSS linear() easing and its duration, for CSS transitions. */
export function cssEasing(s: Spring, points = 32): { easing: string; ms: number } {
  const dur = settle(s);
  const stops: string[] = [];
  for (let i = 0; i <= points; i++) {
    const [d] = at(s, -1, 0, (dur * i) / points);
    stops.push(String(Math.round((1 + d) * 1000) / 1000));
  }
  stops[points] = "1";
  return { easing: `linear(${stops.join(", ")})`, ms: Math.round(dur * 1000) };
}
