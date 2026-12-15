/**
 * The site's demo data and the pure logic behind the demo. No DOM here, so it's testable with bun test.
 * Data comes from src/data/examples.json: real @sotto/core output, copied in by site/sync.ts.
 */
import type { AgentKind, FidelityReport, Intent, TermUse } from "./types.ts";

export interface ExampleRender {
  prompt: string;
  profile: string;
  fidelity: FidelityReport;
}

interface ExampleBase {
  id: string;
  title: string;
  utterance: string;
  agent: AgentKind;
  repo: { name: string; stack: string[] };
  /** What the agent said last, when the example is a follow-up. "" otherwise. */
  lastAgentTurn: string;
  stages: string[];
}

export interface PromptExample extends ExampleBase {
  kind: "prompt";
  renders: Record<string, ExampleRender>;
  terms: TermUse[];
  intent: Intent;
}

export interface QuestionExample extends ExampleBase {
  kind: "question";
  question: { question: string; options: string[]; why: string };
}

export type Example = PromptExample | QuestionExample;

export const TARGET_ORDER: readonly { agent: AgentKind; label: string; app: string }[] = [
  { agent: "claude-code", label: "Claude", app: "Claude Code" },
  { agent: "codex", label: "Codex", app: "Codex" },
  { agent: "cursor", label: "Cursor", app: "Cursor" },
  { agent: "gemini-cli", label: "Gemini", app: "Gemini CLI" },
];

// ---------- boundary parsing ----------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function str(v: unknown, at: string): string {
  if (typeof v !== "string") throw new Error(`${at}: expected a string`);
  return v;
}
function strings(v: unknown, at: string): string[] {
  if (!Array.isArray(v)) throw new Error(`${at}: expected a list`);
  return v.map((x, i) => str(x, `${at}[${i}]`));
}
const AGENTS: readonly AgentKind[] = ["claude-code", "codex", "cursor", "gemini-cli", "other"];
function agent(v: unknown, at: string): AgentKind {
  const found = AGENTS.find((a) => a === v);
  if (!found) throw new Error(`${at}: unknown agent ${String(v)}`);
  return found;
}

function parseRender(v: unknown, at: string): ExampleRender {
  if (!isRecord(v) || !isRecord(v.fidelity)) throw new Error(`${at}: malformed render`);
  return {
    prompt: str(v.prompt, `${at}.prompt`),
    profile: str(v.profile, `${at}.profile`),
    fidelity: {
      specificsPreserved: v.fidelity.specificsPreserved === true,
      untracedClaims: strings(v.fidelity.untracedClaims, `${at}.fidelity.untracedClaims`),
      ungroundedTerms: strings(v.fidelity.ungroundedTerms, `${at}.fidelity.ungroundedTerms`),
    },
  };
}

function parseTerm(v: unknown, at: string): TermUse {
  if (!isRecord(v)) throw new Error(`${at}: malformed term`);
  const t: TermUse = {
    term: str(v.term, `${at}.term`),
    entryId: str(v.entryId, `${at}.entryId`),
    settles: str(v.settles, `${at}.settles`),
  };
  if (v.replaces !== undefined) t.replaces = str(v.replaces, `${at}.replaces`);
  if (v.gloss !== undefined) t.gloss = str(v.gloss, `${at}.gloss`);
  if (v.use !== undefined) t.use = str(v.use, `${at}.use`);
  return t;
}

/** Validates the generated JSON once at load, so a bad regeneration fails the build, not the page. */
export function parseExamples(json: unknown): Example[] {
  if (!Array.isArray(json)) throw new Error("examples: expected a list");
  return json.map((raw, i): Example => {
    const at = `examples[${i}]`;
    if (!isRecord(raw) || !isRecord(raw.repo)) throw new Error(`${at}: malformed example`);
    const base: ExampleBase = {
      id: str(raw.id, `${at}.id`),
      title: str(raw.title, `${at}.title`),
      utterance: str(raw.utterance, `${at}.utterance`),
      agent: agent(raw.agent, `${at}.agent`),
      repo: {
        name: str(raw.repo.name, `${at}.repo.name`),
        stack: strings(raw.repo.stack, `${at}.repo.stack`),
      },
      lastAgentTurn: str(raw.lastAgentTurn, `${at}.lastAgentTurn`),
      stages: strings(raw.stages, `${at}.stages`),
    };
    if (raw.kind === "question") {
      if (!isRecord(raw.question)) throw new Error(`${at}.question: malformed`);
      return {
        ...base,
        kind: "question",
        question: {
          question: str(raw.question.question, `${at}.question.question`),
          options: strings(raw.question.options, `${at}.question.options`),
          why: str(raw.question.why, `${at}.question.why`),
        },
      };
    }
    if (
      raw.kind !== "prompt" ||
      !isRecord(raw.renders) ||
      !isRecord(raw.intent) ||
      !Array.isArray(raw.terms)
    ) {
      throw new Error(`${at}: malformed prompt example`);
    }
    const renders: Record<string, ExampleRender> = {};
    for (const t of TARGET_ORDER)
      renders[t.agent] = parseRender(raw.renders[t.agent], `${at}.renders.${t.agent}`);
    const intent = raw.intent;
    return {
      ...base,
      kind: "prompt",
      renders,
      terms: raw.terms.map((t, j) => parseTerm(t, `${at}.terms[${j}]`)),
      intent: {
        outcome: str(intent.outcome, `${at}.intent.outcome`),
        specifics: strings(intent.specifics, `${at}.intent.specifics`),
        constraints: strings(intent.constraints, `${at}.intent.constraints`),
        avoid: strings(intent.avoid, `${at}.intent.avoid`),
        doneWhen: strings(intent.doneWhen, `${at}.intent.doneWhen`),
        keep: strings(intent.keep, `${at}.intent.keep`),
        suggestions: strings(intent.suggestions, `${at}.intent.suggestions`),
        scope: intent.scope === "minimal" || intent.scope === "ambitious" ? intent.scope : "normal",
        ...(intent.symptom === undefined ? {} : { symptom: str(intent.symptom, `${at}.intent.symptom`) }),
      },
    };
  });
}

// ---------- prompt segments with term highlights ----------

export type Segment = { text: string; term?: TermUse };

/** Splits a prompt so the first occurrence of each added term can be highlighted. The render may capitalise a term at a line start, so matching ignores case. */
export function segments(prompt: string, terms: readonly TermUse[]): Segment[] {
  const lower = prompt.toLowerCase();
  const hits = terms
    .map((term) => {
      // A lexicon term may carry an aside the render leaves out: "seamless (gapless) looping" → "seamless looping".
      const full = term.term.toLowerCase();
      const short = full.replace(/\s*\([^)]*\)/g, "").trim();
      const at = lower.indexOf(full);
      return at >= 0 ? { term, at, len: full.length } : { term, at: lower.indexOf(short), len: short.length };
    })
    .filter((h) => h.at >= 0 && h.len > 0)
    .sort((a, b) => a.at - b.at);
  const out: Segment[] = [];
  let cursor = 0;
  for (const { term, at, len } of hits) {
    if (at < cursor) continue;
    if (at > cursor) out.push({ text: prompt.slice(cursor, at) });
    out.push({ text: prompt.slice(at, at + len), term });
    cursor = at + len;
  }
  if (cursor < prompt.length) out.push({ text: prompt.slice(cursor) });
  return out;
}

// ---------- which of the user's words were kept ----------

const WORD = /[\p{L}\p{N}'’]+/gu;
const fold = (w: string) => w.toLowerCase().replace(/['’]/g, "'");
/** Shortest run of the user's words that counts as kept word for word. */
const MIN_RUN = 4;

/**
 * Character spans of the utterance whose words appear in the prompt verbatim, in runs of at least
 * MIN_RUN words (case and punctuation ignored). This is what the "Kept word for word" underline shows.
 */
export function keptSpans(utterance: string, prompt: string): [number, number][] {
  const words = [...utterance.matchAll(WORD)].map((m) => ({
    w: fold(m[0]),
    start: m.index,
    end: m.index + m[0].length,
  }));
  const p = [...prompt.matchAll(WORD)].map((m) => fold(m[0]));
  const grams = new Set<string>();
  for (let i = 0; i + MIN_RUN <= p.length; i++) grams.add(p.slice(i, i + MIN_RUN).join(" "));
  const covered = new Array<boolean>(words.length).fill(false);
  for (let i = 0; i + MIN_RUN <= words.length; i++) {
    if (
      grams.has(
        words
          .slice(i, i + MIN_RUN)
          .map((x) => x.w)
          .join(" "),
      )
    )
      covered.fill(true, i, i + MIN_RUN);
  }
  const spans: [number, number][] = [];
  for (let i = 0; i < words.length; i++) {
    if (!covered[i]) continue;
    let j = i;
    while (j + 1 < words.length && covered[j + 1]) j++;
    const a = words[i];
    const b = words[j];
    if (a && b) spans.push([a.start, b.end]);
    i = j;
  }
  return spans;
}

export function fidelitySummary(e: PromptExample, target: string): { ok: boolean; text: string } {
  const r = e.renders[target];
  const f = r?.fidelity;
  if (!f?.specificsPreserved || f.untracedClaims.length > 0 || f.ungroundedTerms.length > 0) {
    return { ok: false, text: "One of your phrases changed. Check before sending." };
  }
  const n = e.terms.length;
  const terms = n === 0 ? "No terms added" : `${n} ${n === 1 ? "term" : "terms"} added`;
  // Same line as the app (design/app/SPEC.md): phrases the compiler kept as quotes, else that it checked.
  const k = e.intent.specifics.length;
  const words = k === 0 ? "your words checked" : `${k} ${k === 1 ? "phrase" : "phrases"} kept`;
  return { ok: true, text: `${terms} · ${words}` };
}

// ---------- the "one thought, every agent" example ----------

export interface RetargetExample {
  utterance: string;
  repo: { name: string; stack: string[] };
  terms: TermUse[];
  renders: Record<string, ExampleRender>;
  model: string;
}

/** Validates src/data/retarget.json (written by site/scripts/record-retarget.ts). */
export function parseRetarget(json: unknown): RetargetExample {
  if (!isRecord(json) || !isRecord(json.repo) || !isRecord(json.renders) || !isRecord(json._meta)) {
    throw new Error("retarget: malformed");
  }
  if (!Array.isArray(json.terms)) throw new Error("retarget.terms: expected a list");
  const renders: Record<string, ExampleRender> = {};
  for (const t of TARGET_ORDER) renders[t.agent] = parseRender(json.renders[t.agent], `retarget.${t.agent}`);
  return {
    utterance: str(json.utterance, "retarget.utterance"),
    repo: {
      name: str(json.repo.name, "retarget.repo.name"),
      stack: strings(json.repo.stack, "retarget.repo.stack"),
    },
    terms: json.terms.map((t, i) => parseTerm(t, `retarget.terms[${i}]`)),
    renders,
    model: str(json._meta.label, "retarget._meta.label"),
  };
}
