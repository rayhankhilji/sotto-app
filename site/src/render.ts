/**
 * HTML for the demo and the example-driven sections. Shared by the build (static first paint, works
 * without JS) and by main.ts (re-render when you switch example or target), so both always agree.
 * Every string from data passes through esc().
 */

import {
  type Example,
  fidelitySummary,
  keptSpans,
  type PromptExample,
  segments,
  TARGET_ORDER,
} from "./examples.ts";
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

/** The utterance as words (so playback can reveal them) with the phrases Sotto kept underlined. */
/** The prompt the "kept word for word" underline is measured against: the one for the agent you were in. */
function keptAgainst(e: PromptExample): string {
  return e.renders[e.agent]?.prompt ?? "";
}

export function utteranceHtml(e: Example): string {
  const spans = e.kind === "prompt" ? keptSpans(e.utterance, keptAgainst(e)) : [];
  const parts: string[] = [];
  let i = 0;
  const words = (text: string) =>
    text
      .split(/(\s+)/)
      .map((w) => (w.trim() ? `<span class="w">${esc(w)}</span>` : w))
      .join("");
  for (const [a, b] of spans) {
    if (a < i) continue;
    parts.push(words(e.utterance.slice(i, a)));
    parts.push(`<span class="kept">${words(e.utterance.slice(a, b))}</span>`);
    i = b;
  }
  parts.push(words(e.utterance.slice(i)));
  return parts.join("");
}

export function glossHtml(t: TermUse, id: string): string {
  // Spans only: this sits inside <pre>, where block elements aren't allowed.
  const said = t.replaces
    ? `<span class="g-k">You said</span><span class="g-v said">“${esc(t.replaces)}”</span>`
    : "";
  const def = t.gloss ? `<span class="g-def">${esc(t.gloss)}</span>` : "";
  return `<span class="gloss" role="tooltip" id="${id}"><span class="g-term">${esc(t.term)}</span>${def}<span class="g-k">Settles</span><span class="g-v">${esc(t.settles)}</span>${said}</span>`;
}

/** Prompt text split into lines (for the settle) with added terms highlighted and explained. */
export function promptHtml(e: PromptExample, target: string): string {
  const render = e.renders[target];
  if (!render) return "";
  let n = 0;
  const html = segments(render.prompt, e.terms)
    .map((s) => {
      if (!s.term) return esc(s.text);
      const id = `g-${e.id}-${n++}`;
      return `<span class="term" tabindex="0" aria-describedby="${id}"><span class="t">${esc(s.text)}</span>${glossHtml(s.term, id)}</span>`;
    })
    .join("");
  return html
    .split("\n")
    .map((line, i) => `<span class="ln" style="--i:${Math.min(i, 12)}">${line || " "}</span>`)
    .join("");
}

export function chipsHtml(active: string): string {
  return TARGET_ORDER.map(
    (t) =>
      `<button type="button" class="chip" role="radio" aria-checked="${t.agent === active}" data-target="${t.agent}">${t.label}</button>`,
  ).join("");
}

export function cardBodyHtml(e: Example, target: string): string {
  if (e.kind === "question") {
    const q = e.question;
    return `<div class="question"><p class="q">${esc(q.question)}</p><p class="why">${esc(q.why)}</p><ol class="opts">${q.options
      .map((o, i) => `<li><span class="kc">${i + 1}</span>${esc(o)}</li>`)
      .join(
        "",
      )}</ol><p class="q-note">Sotto asks one question, and only when two readings would build different things.</p></div>`;
  }
  return `<pre class="prompt" aria-label="Compiled prompt for ${esc(appName(target))}">${promptHtml(e, target)}</pre>`;
}

export function cardFootHtml(e: Example, target: string): string {
  if (e.kind === "question") {
    const keys = e.question.options.map((_, i) => String(i + 1));
    const list = keys.length > 1 ? `${keys.slice(0, -1).join(", ")} or ${keys.at(-1)}` : (keys[0] ?? "1");
    return `<span class="fid">Answer with ${list}, then it compiles</span>`;
  }
  const f = fidelitySummary(e, target);
  const dot = e.terms.length > 0 ? `<span class="sig" aria-hidden="true">●</span> ` : "";
  return `<span class="fid${f.ok ? "" : " bad"}">${dot}${esc(f.text)}</span><span class="keys" aria-hidden="true"><span class="kc">↩</span> Insert <span class="kc">⌘↩</span> Insert and send</span>`;
}

export function contextHtml(e: Example): string {
  const stack = e.repo.stack.length > 0 ? ` · ${e.repo.stack.map(esc).join(", ")}` : "";
  return `${esc(appName(e.agent))} · ${esc(e.repo.name)}${stack}`;
}

/** The demo's inner markup for one example and target. */
const hasKept = (e: Example): boolean =>
  e.kind === "prompt" && keptSpans(e.utterance, keptAgainst(e)).length > 0;

export function demoHtml(e: Example, target: string): string {
  const last = e.lastAgentTurn
    ? `<div class="agent-said"><span class="label">${esc(appName(e.agent))} just said</span><p>${esc(e.lastAgentTurn)}</p></div>`
    : "";
  return `<div class="said-pane">
      <div class="pane-head"><span class="label">You said</span><span class="ctx">${contextHtml(e)}</span></div>
      ${last}
      <p class="utterance">${utteranceHtml(e)}</p>
      <p class="legend"${hasKept(e) ? "" : " hidden"}><span class="kept-swatch" aria-hidden="true"></span>Kept word for word</p>
    </div>
    <div class="card" data-kind="${e.kind}">
      <div class="card-head">
        <div class="status" aria-live="polite">${markSvg(18)}<span class="status-text">${e.kind === "question" ? "One question" : "Compiled"}</span></div>
        <div class="chips" role="radiogroup" aria-label="Target agent"${e.kind === "question" ? " hidden" : ""}>${chipsHtml(target)}</div>
      </div>
      <div class="well">${cardBodyHtml(e, target)}</div>
      <div class="card-foot">${cardFootHtml(e, target)}</div>
    </div>`;
}

export function exampleTabsHtml(examples: readonly Example[], active: string): string {
  return examples
    .map(
      (e) =>
        `<button type="button" class="tab" role="tab" aria-selected="${e.id === active}" data-example="${esc(e.id)}">${esc(e.title)}</button>`,
    )
    .join("");
}

/** Four renders of the same intent, side by side, trimmed to the first lines. */
/**
 * The layout each agent gets once a brief needs structure (three or more kinds of content, or pasted text).
 * Section order mirrors @sotto/core's renderer (packages/core/src/render.ts); short briefs are plain prose.
 */
const LAYOUTS: Record<string, { lines: string[]; note: string }> = {
  "claude-code": {
    lines: [
      "<goal>",
      "<in_my_words>",
      "<approach>",
      "<constraints>",
      "<context>",
      "<done_when>",
      "<not_decided>",
    ],
    note: "XML tags around each kind of content; pasted text in <selection>.",
  },
  codex: {
    lines: ["## Goal", "## Context", "## Constraints", "## Done when"],
    note: "Markdown sections: goal, context, constraints, done when.",
  },
  cursor: {
    lines: [
      "The goal, in a sentence",
      "Files: @path/you/named.ts",
      "## Approach",
      "## Constraints",
      "## Done when",
    ],
    note: "Plain Markdown, with files you named as @-mentions.",
  },
  "gemini-cli": {
    lines: ["## Constraints", "## Context", "## Done when", "## Task"],
    note: "Constraints first, the task last.",
  },
};

export function formatsHtml(e: PromptExample): string {
  return TARGET_ORDER.map((t) => {
    const r = e.renders[t.agent];
    const layout = LAYOUTS[t.agent];
    if (!r || !layout) return "";
    return `<figure class="format"><figcaption>${esc(t.app)}<span>${esc(r.profile)}</span></figcaption><pre>${esc(layout.lines.join("\n"))}</pre><p class="more">${esc(layout.note)}</p></figure>`;
  }).join("");
}
