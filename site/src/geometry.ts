/**
 * The hero's hairpin: two curves that enter from the left edge and close on the point. Shared by the build
 * (the static SVG for 1440 wide) and main.ts (recomputed for the real layout), so both draw the same shape.
 */
export interface Arms {
  upper: string;
  lower: string;
}

const r = (n: number) => Math.round(n * 10) / 10;

/** Curves from the left edge (at heights y1 and y2) that close on the point (ax, ay). */
export function arms(ax: number, ay: number, y1: number, y2: number): Arms {
  const x0 = -24;
  const ex = ax - 14;
  const gap = 2.5;
  return {
    upper: `M${x0} ${r(y1)} C${r(ax * 0.3)} ${r(y1 - (ay - y1) * 0.35)} ${r(ax * 0.62)} ${r(ay - (ay - y1) * 0.3)} ${r(ex)} ${r(ay - gap)}`,
    lower: `M${x0} ${r(y2)} C${r(ax * 0.34)} ${r(y2 + (y2 - ay) * 0.1)} ${r(ax * 0.66)} ${r(ay + (y2 - ay) * 0.28)} ${r(ex)} ${r(ay + gap)}`,
  };
}

/** Desktop hero at 1440×836 (a 900 tall window under the top bar): the point sits 58% across, 168 up. */
export const STAGE = { w: 1440, h: 836, ax: 0.58, fromBottom: 168, up: 100, down: 150 } as const;

/**
 * Breaks what someone said into phrases short enough to read on one arm (at most `max` characters), preferring
 * to break after punctuation once a phrase is half full.
 */
export function phrases(text: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && next.length > max) {
      out.push(cur);
      cur = word;
      continue;
    }
    cur = next;
    if (cur.length >= max * 0.5 && /[,.?!]$/.test(word)) {
      out.push(cur);
      cur = "";
    }
  }
  if (cur) out.push(cur);
  return out;
}
