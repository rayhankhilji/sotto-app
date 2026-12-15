/**
 * Records the "one thought, every agent" example: one real compile through the Sotto monorepo's @sotto/core
 * (one model call), then core's retarget to each agent, which makes no model call. Writes
 * site/src/data/retarget.json with the model's reply, so the renders can be replayed and checked offline.
 *
 *   bun site/scripts/record-retarget.ts ../sotto            replay the stored reply through today's core
 *   bun site/scripts/record-retarget.ts ../sotto --live     call the model once (checks the team budget first)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const MODEL = "openrouter/anthropic/claude-sonnet-5.5";
const OUT = join(import.meta.dir, "../src/data/retarget.json");
const mono = resolve(process.argv[2] ?? join(import.meta.dir, "../../../sotto"));
if (!existsSync(join(mono, "packages/core/src/index.ts")))
  throw new Error(`${mono} is not the Sotto monorepo`);
const live = process.argv.includes("--live");

const utterance =
  "ok the music in the harbour level, there's a hiccup when it repeats, you can totally hear where the loop starts again, I want it to just keep rolling like the tide. and when you open the pause menu it should go all muffled like you're hearing it from underwater, but don't just turn the volume down, that sounds cheap, and the waves and the gulls should keep going underneath. oh and it has to work on my phone";
const repo = { name: "harbour-days", stack: ["phaser", "typescript", "vite", "web-audio"] };
const context = {
  app: { name: "Ghostty", agent: "claude-code" },
  repo: { root: `/Users/sam/code/${repo.name}`, ...repo, tree: [], recentCommits: [], dirty: [] },
  gatheredAt: "2026-12-15T14:32:00.000Z",
};
const TARGETS = [
  { agent: "claude-code", target: { agent: "claude-code", model: "claude-opus-5-5" } },
  { agent: "codex", target: { agent: "codex", model: "gpt-6.3-astra" } },
  { agent: "cursor", target: { agent: "cursor" } },
  { agent: "gemini-cli", target: { agent: "gemini-cli" } },
] as const;

// The monorepo is loaded at run time so this repo builds and typechecks without it.
interface Rendered {
  prompt: string;
  profile: string;
  fidelity: unknown;
}
interface Compiled {
  kind: string;
  terms: unknown[];
  intent: unknown;
}
interface Core {
  builtinLexicons(): unknown;
  compile(req: unknown, deps: unknown): Promise<Compiled>;
  retarget(result: Compiled, req: unknown, deps: unknown): Rendered;
}
interface Providers {
  createLLM(target: { kind: string; model: string; apiKey?: string }): {
    id: string;
    complete(r: unknown): Promise<{ text: string; ms: number }>;
  };
}
const core = (await import(join(mono, "packages/core/src/index.ts"))) as Core;

let reply: unknown = live ? undefined : JSON.parse(readFileSync(OUT, "utf8")).reply;
let llm: { id: string; complete(r: unknown): Promise<{ text: string; ms: number }> };
if (live) {
  const budget = Bun.spawnSync(["bash", join(mono, "scripts/openrouter-budget.sh")], {
    stdout: "inherit",
    stderr: "inherit",
  });
  if (budget.exitCode !== 0) throw new Error("OpenRouter budget check failed; not calling a model");
  const providers = (await import(join(mono, "packages/providers/src/index.ts"))) as Providers;
  const model = providers.createLLM({
    kind: "openrouter",
    model: MODEL.replace(/^openrouter\//, ""),
    apiKey: process.env.OPENROUTER_API_KEY ?? "proxy-injected",
  });
  llm = {
    id: model.id,
    async complete(r) {
      const res = await model.complete(r);
      reply = JSON.parse(res.text);
      return res;
    },
  };
} else {
  if (reply === undefined) throw new Error("retarget.json has no stored reply; run with --live");
  llm = { id: MODEL, complete: async () => ({ text: JSON.stringify(reply), ms: 0 }) };
}

const lexicons = core.builtinLexicons();
const request = { utterance, target: TARGETS[0].target, context, learn: true };
const result = await core.compile(request, { llm, lexicons });
if (result.kind !== "prompt") throw new Error(`expected a prompt, got ${result.kind}`);
const renders: Record<string, Rendered> = {};
for (const { agent, target } of TARGETS) {
  const r = core.retarget(result, { ...request, target }, { lexicons });
  renders[agent] = { prompt: r.prompt, profile: r.profile, fidelity: r.fidelity };
}
const coreCommit = (
  await Bun.$`git log -1 --format=%h -- packages/core packages/contracts`.cwd(mono).text()
).trim();
const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : undefined;
const out = {
  _meta: {
    model: MODEL,
    label: "Claude Sonnet 5.5",
    coreCommit,
    recordedAt: live ? new Date().toISOString().slice(0, 10) : (previous?._meta?.recordedAt ?? ""),
    how: "One compile through @sotto/core (one model call), then core's retarget for each agent with no model call. Recorded with site/scripts/record-retarget.ts.",
  },
  id: "harbour-music",
  title: "Harbour music",
  agent: "claude-code",
  utterance,
  repo,
  terms: result.terms,
  renders,
  reply,
};
writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
console.log(`wrote ${OUT} (core ${coreCommit})`);
