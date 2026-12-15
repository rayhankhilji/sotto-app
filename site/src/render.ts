/**
 * HTML for every demo on the page, rendered at build time. The page is complete without JavaScript: each demo
 * is drawn in its final state, and main.ts only animates what is already there. Every string from data passes
 * through esc().
 */
import {
  type ExampleRender,
  fidelitySummary,
  keptSpans,
  type PromptExample,
  type RetargetExample,
  segments,
  TARGET_ORDER,
} from "./examples.ts";
import { arms, phrases, STAGE } from "./geometry.ts";
import type { TermUse } from "./types.ts";

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

export const appName = (agent: string): string =>
  TARGET_ORDER.find((t) => t.agent === agent)?.app ?? "your agent";

export function markSvg(size: number, cls = ""): string {
  return `<svg class="mark ${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 19 L45.5 30.6 M8 45 L45.5 33.4" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><circle class="pt" cx="55" cy="32" r="4.75"/></svg>`;
}

// ---------- prompt text ----------

type Mark = "term" | "kept";
interface Span {
  a: number;
  b: number;
  mark: Mark;
  term?: TermUse;
}

/** Character spans to mark in a prompt: added terms, and optionally the runs of the user's own words. */
function spansFor(prompt: string, terms: readonly TermUse[], keptFrom?: string): Span[] {
  const out: Span[] = [];
  let at = 0;
  for (const s of segments(prompt, terms)) {
    if (s.term) out.push({ a: at, b: at + s.text.length, mark: "term", term: s.term });
    at += s.text.length;
  }
  if (keptFrom !== undefined) {
    for (const [a, b] of keptSpans(prompt, keptFrom)) {
      if (!out.some((t) => a < t.b && b > t.a)) out.push({ a, b, mark: "kept" });
    }
  }
  return out.sort((x, y) => x.a - y.a);
}

/** Stable key for a line, so the same line can be followed from one agent's render to the next. */
export const lineKey = (line: string): string => {
  let h = 5381;
  for (let i = 0; i < line.length; i++) h = ((h << 5) + h + line.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

/**
 * The prompt as one span per line (for the staggered settle and the retarget FLIP). Added terms get the
 * yellow underline; with `keptFrom`, runs of the user's words are marked so they can stay bright.
 */
export function promptLines(
  prompt: string,
  terms: readonly TermUse[],
  opts: { keptFrom?: string; keys?: boolean } = {},
): string {
  const spans = spansFor(prompt, terms, opts.keptFrom);
  let n = 0;
  let line = 0;
  let pos = 0;
  const out: string[] = [];
  for (const text of prompt.split("\n")) {
    const start = pos;
    const end = pos + text.length;
    let html = "";
    let cur = start;
    for (const s of spans) {
      if (s.b <= start || s.a >= end) continue;
      const a = Math.max(s.a, start);
      const b = Math.min(s.b, end);
      html += esc(prompt.slice(cur, a));
      const body = esc(prompt.slice(a, b));
      html +=
        s.mark === "term"
          ? `<span class="tm" style="--t:${n++}" title="${esc(s.term?.gloss ?? "")}">${body}</span>`
          : `<span class="kp">${body}</span>`;
      cur = b;
    }
    html += esc(prompt.slice(cur, end));
    const key = opts.keys && text.trim() ? ` data-k="${lineKey(text)}"` : "";
    const cls = /^(<\/?[a-z_]+>|## .*|Done when:|.*:)$/.test(text.trim()) ? "ln hd" : "ln";
    out.push(`<span class="${cls}"${key} style="--i:${Math.min(line++, 14)}">${html || " "}</span>`);
    pos = end + 1;
  }
  return out.join("");
}

// ---------- the instrument (the app's overlay: pill and sheet) ----------

const KEYS = `<span class="i-keys" aria-hidden="true"><span class="i-kc">↵ Insert</span><span>⌘↵ send</span><span>esc</span></span>`;

function tabsHtml(active: string): string {
  return `<span class="i-tabs" aria-hidden="true">${TARGET_ORDER.map(
    (t) => `<span${t.agent === active ? ' class="on"' : ""} data-agent="${t.agent}">${t.label}</span>`,
  ).join("")}</span>`;
}

const ctxLine = (repo: { name: string; stack: string[] }): string =>
  [repo.name, repo.stack[0] ?? ""].filter(Boolean).map(esc).join(" · ");

function fidText(e: PromptExample): string {
  const n = e.terms.length;
  return n === 0 ? "your words kept" : `${n} ${n === 1 ? "term" : "terms"} added · your words kept`;
}

/** One example's sheet contents. */
function pageHtml(e: PromptExample, hidden: boolean, extra = ""): string {
  const render = e.renders[e.agent];
  if (!render) throw new Error(`${e.id} has no render for ${e.agent}`);
  if (!fidelitySummary(e, e.agent).ok) throw new Error(`${e.id} fails its fidelity check`);
  const stages = e.stages.join(",");
  return `<div class="i-page sweep"${hidden ? " hidden" : ""} data-id="${esc(e.id)}" data-agent="${e.agent}" data-repo="${esc(e.repo.name)}" data-app="${esc(appName(e.agent))}" data-fid="${esc(fidText(e))}" data-terms="${e.terms.length}" data-stages="${esc(stages)}">
<div class="i-top">${tabsHtml(e.agent)}<span class="i-ctx">${ctxLine(e.repo)}</span></div>
<div class="i-main${render.prompt.length > 560 ? " fades" : ""}"><pre class="i-prompt" aria-label="Compiled prompt for ${esc(appName(e.agent))}">${promptLines(render.prompt, e.terms)}</pre>${extra}</div>
</div>`;
}

/**
 * The instrument, drawn open. `anchor` says where the pill sits when it is closed: bottom left (the hero, where
 * the pill is the hairpin's point) or bottom centre (like the app, centred over the window).
 */
/** The app's hairpin meter: 13 bars whose envelope narrows into the point (DIRECTION-v2). */
const METER = `<span class="i-meter" aria-hidden="true">${Array.from(
  { length: 13 },
  (_, i) => `<i style="--e:${(1 - (0.82 * i) / 12).toFixed(3)}"></i>`,
).join("")}</span>`;

export function instrumentHtml(
  pages: string,
  label: string,
  anchor: "left" | "center",
  cls = "",
  meter = false,
): string {
  return `<div class="inst ${cls}" data-anchor="${anchor}">
<div class="i-shade i-shade-sheet" aria-hidden="true"></div><div class="i-shade i-shade-pill" aria-hidden="true"></div>
<div class="i-body">${pages}
<span class="i-more" aria-hidden="true"></span>
<div class="i-foot"><span class="i-lead">${meter ? METER : ""}<span class="i-dot" aria-hidden="true"></span><span class="i-label"><span>${esc(label)}</span></span></span>${KEYS}</div>
</div></div>`;
}

// ---------- hero ----------

/** Longest phrase on one arm in the static frame (1440 wide); main.ts works it out for the real width. */
const STATIC_PHRASE = 64;

export function heroHtml(examples: readonly PromptExample[]): string {
  const first = examples[0];
  if (!first) throw new Error("the hero needs at least one example");
  const { w, h } = STAGE;
  const ax = w * STAGE.ax;
  const ay = h - STAGE.fromBottom;
  const a = arms(ax, ay, ay - STAGE.up, Math.min(h - 24, ay + STAGE.down));
  const [upper = "", lower = ""] = phrases(first.utterance, STATIC_PHRASE);
  const svg = `<svg class="arms" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false">
<defs><linearGradient id="fade-g" gradientUnits="userSpaceOnUse" x1="${ax - 320}" x2="${ax - 24}" y1="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="fade" maskUnits="userSpaceOnUse" x="-40" y="-40" width="${w + 80}" height="${h + 80}"><rect x="-40" y="-40" width="${w + 80}" height="${h + 80}" fill="url(#fade-g)"/></mask></defs>
<path id="arm-a" class="arm" d="${a.upper}"/><path id="arm-b" class="arm" d="${a.lower}"/>
<g mask="url(#fade)"><text class="said said-a" dy="-10"><textPath href="#arm-a" startOffset="7%">${esc(upper)}</textPath></text>
<text class="said said-b" dy="25"><textPath href="#arm-b" startOffset="7%">${esc(lower)}</textPath></text></g>
</svg>`;
  const pages = examples.map((e, i) => pageHtml(e, i > 0)).join("");
  const switcher = examples
    .map(
      (e, i) =>
        `<button type="button" class="sw" aria-pressed="${i === 0}" data-i="${i}" data-said="${esc(e.utterance)}"><span class="sw-bar" aria-hidden="true"></span>${esc(e.title)}</button>`,
    )
    .join("");
  const said = examples
    .map(
      (e, i) =>
        `<p class="sr-only"${i > 0 ? " hidden" : ""} data-heard="${i}">You said: “${esc(e.utterance)}”</p>`,
    )
    .join("");
  return `<div class="stage">${svg}${said}${instrumentHtml(pages, fidText(first), "left", "hero-inst anim")}
<div class="switcher" hidden>${switcher}</div></div>`;
}

// ---------- it sees what you're building ----------

export function seesHtml(e: PromptExample): string {
  const render = e.renders[e.agent];
  if (!render || !e.lastAgentTurn) throw new Error(`${e.id} must be a follow-up with a render`);
  // The phrase Sotto took from the session, not from what the user said: shown as an addition.
  const fromSession = "the SpotLight settings per table lamp";
  if (!render.prompt.includes(fromSession) || !e.lastAgentTurn.includes("SpotLight per table lamp")) {
    throw new Error(`${e.id}: the session phrase moved; update seesHtml`);
  }
  const lines = promptLines(render.prompt, e.terms).replace(
    esc(fromSession),
    `<span class="tm from" style="--t:0">${esc(fromSession)}</span>`,
  );
  const page = `<div class="i-page sweep" data-agent="${e.agent}" data-repo="${esc(e.repo.name)}">
<div class="i-top">${tabsHtml(e.agent)}<span class="i-ctx">${ctxLine(e.repo)}</span></div>
<div class="i-main"><pre class="i-prompt" aria-label="Compiled follow-up for ${esc(appName(e.agent))}">${lines}</pre><p class="i-note"><span class="i-note-line" aria-hidden="true"></span>From Claude's last turn, not from what you said</p></div>
</div>`;
  const stack = e.repo.stack.map(esc).join(" · ");
  return `<div class="term" aria-label="A terminal running Claude Code in the pool-hall repo">
<div class="term-bar"><span class="term-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="term-title"><span class="src" data-src="repo">~/code/${esc(e.repo.name)}</span> · claude</span></div>
<div class="term-body">
<p class="t-user"><span aria-hidden="true">&gt; </span>Relight the pool hall scene so the only light is the lamps over the tables.</p>
<p class="t-agent src" data-src="session"><span aria-hidden="true">⏺ </span>${esc(e.lastAgentTurn)}</p>
<p class="t-files"><span class="src" data-src="stack">package.json</span><span>CLAUDE.md</span><span>src/scene.ts</span></p>
<p class="t-user t-cursor"><span aria-hidden="true">&gt; </span><span class="t-caret" aria-hidden="true"></span></p>
</div>
<div class="chips" aria-hidden="true"><span class="chip" data-from="repo">${esc(e.repo.name)}</span><span class="chip" data-from="stack">${stack}</span><span class="chip" data-from="session">Claude's last turn</span></div>
<p class="heard" aria-label="You said"><span>${esc(e.utterance)}</span></p>
${instrumentHtml(page, "your words kept", "center", "sees-inst anim", true)}
</div>`;
}

// ---------- one thought, every agent ----------

const LAYOUT_NOTE: Record<string, string> = {
  "claude-code": "XML tags around each kind of content, the check last.",
  codex: "Markdown sections: goal, context, constraints, done when.",
  cursor: "Plain Markdown, no ceremony; files you name become @-mentions.",
  "gemini-cli": "One delimiter style, constraints first, the task last.",
};

export function retargetHtml(r: RetargetExample): string {
  const bodies = TARGET_ORDER.map((t, i) => {
    const render: ExampleRender | undefined = r.renders[t.agent];
    if (!render) throw new Error(`retarget has no ${t.agent} render`);
    return `<pre class="i-prompt rt-body${i === 0 ? " on" : ""}" data-agent="${t.agent}" data-profile="${esc(render.profile)}"${i === 0 ? "" : ' aria-hidden="true"'}>${promptLines(render.prompt, r.terms, { keys: true })}</pre>`;
  }).join("");
  const tabs = TARGET_ORDER.map(
    (t, i) =>
      `<button type="button" role="tab" aria-selected="${i === 0}" data-agent="${t.agent}" data-note="${esc(LAYOUT_NOTE[t.agent] ?? "")}">${t.label}</button>`,
  ).join("");
  const first = r.renders["claude-code"];
  return `<div class="inst rt-inst open" data-anchor="center">
<div class="i-shade i-shade-sheet" aria-hidden="true"></div>
<div class="i-body">
<div class="i-top"><span class="rt-tabs" role="tablist" aria-label="Target agent" hidden>${tabs}</span><span class="i-tabs rt-static" aria-hidden="true">${TARGET_ORDER.map((t, i) => `<span${i === 0 ? ' class="on"' : ""}>${t.label}</span>`).join("")}</span><span class="i-ctx rt-profile">${esc(first?.profile ?? "")}</span></div>
<div class="i-main rt-main">${bodies}</div>
<div class="i-foot"><span class="i-label"><span class="rt-note">${esc(LAYOUT_NOTE["claude-code"] ?? "")}</span></span><span class="i-zero">0 model calls</span></div>
</div></div>`;
}

// ---------- your words stay yours ----------

/** What the user said, as words; runs that reach the prompt verbatim are marked, the rest can dim. */
export function saidHtml(utterance: string, prompt: string): string {
  const spans = keptSpans(utterance, prompt);
  let out = "";
  let i = 0;
  const words = (text: string, cls: string) =>
    text
      .split(/(\s+)/)
      .map((w) => (w.trim() ? `<span class="${cls}">${esc(w)}</span>` : w))
      .join("");
  for (const [a, b] of spans) {
    out += words(utterance.slice(i, a), "dw");
    out += `<span class="kw">${esc(utterance.slice(a, b))}</span>`;
    i = b;
  }
  return out + words(utterance.slice(i), "dw");
}

export function wordsHtml(e: PromptExample): string {
  const render = e.renders[e.agent];
  if (!render) throw new Error(`${e.id} has no render`);
  const f = render.fidelity;
  const kept = keptSpans(e.utterance, render.prompt).length;
  const page = `<div class="i-page"><div class="i-top"><span class="i-tabs" aria-hidden="true"><span class="on">${esc(appName(e.agent))}</span></span><span class="i-ctx">${ctxLine(e.repo)}</span></div>
<div class="i-main"><pre class="i-prompt words-prompt" aria-label="What Sotto sent">${promptLines(render.prompt, e.terms, { keptFrom: e.utterance })}</pre></div></div>`;
  const checks = [
    ["Your phrases kept", f.specificsPreserved ? "yes" : "no"],
    ["Runs of your words, verbatim", String(kept)],
    ["Terms added, each from a lexicon", String(e.terms.length)],
    ["Claims you didn't make", String(f.untracedClaims.length)],
    ["Terms with no source", String(f.ungroundedTerms.length)],
  ]
    .map(([k, v]) => `<li><span>${esc(k ?? "")}</span><span class="v">${esc(v ?? "")}</span></li>`)
    .join("");
  return `<figure class="said-fig"><figcaption class="cap">You said</figcaption><p class="said-big">“${saidHtml(e.utterance, render.prompt)}”</p></figure>
<div class="sent-fig"><p class="cap">Sotto sent</p>${instrumentHtml(page, fidText(e), "center", "words-inst open sweep")}</div>
<div class="checks"><p class="cap">Fidelity check, on every prompt</p><ul>${checks}</ul></div>`;
}
