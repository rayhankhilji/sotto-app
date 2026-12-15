/**
 * Builds the site: one HTML file with inlined CSS and a statically rendered demo, one small hashed JS module
 * that makes the demo interactive, and the files in site/public/. Vercel serves the repo as is, so the
 * output goes to the repo root and is committed. There is no build step at deploy time.
 *
 *   bun site/build.ts            build into the repo root
 *   bun site/build.ts --watch    rebuild on change (serve the repo root with any static server)
 *
 * Inputs from the Sotto monorepo (tokens, fonts, favicons, lockup, compiled examples) are copied in by
 * site/sync.ts and committed, so this build needs nothing outside this repo.
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, watch, writeFileSync } from "node:fs";
import { join } from "node:path";
import data from "./src/data/examples.json";
import source from "./src/data/source.json";
import { type Example, type PromptExample, parseExamples, segments } from "./src/examples.ts";
import {
  cardFootHtml,
  demoHtml,
  esc,
  exampleTabsHtml,
  formatsHtml,
  glossHtml,
  markSvg,
} from "./src/render.ts";

const HERE = import.meta.dir;
export const REPO = join(HERE, "..");

function find(examples: Example[], id: string): Example {
  const e = examples.find((x) => x.id === id);
  if (!e) throw new Error(`examples.json has no "${id}"; run bun site/sync.ts`);
  return e;
}

function asPrompt(e: Example): PromptExample {
  if (e.kind !== "prompt") throw new Error(`${e.id} must be a compiled prompt`);
  return e;
}

/** The lockup with theme-aware colours: strokes and letters follow currentColor, the point stays signal. */
function lockup(): string {
  return readFileSync(join(HERE, "src/lockup.svg"), "utf8")
    .trim()
    .replace(/<title>.*?<\/title>/, "")
    .replace(/ role="img" aria-label="Sotto"/, ' aria-hidden="true" focusable="false"')
    .replaceAll("#0F1013", "currentColor")
    .replace(/<circle([^>]*) fill="#FFD43D"/, '<circle$1 class="pt"');
}

function followupHtml(e: PromptExample): string {
  return `<div class="agent-said"><span class="label">Claude Code just said</span><p>${esc(e.lastAgentTurn)}</p></div>
    <p class="said-line"><span class="label">You said</span>“${esc(e.utterance)}”</p>
    <div class="card"><div class="card-head"><div class="status">${markSvg(18)}<span>Compiled for Claude Code</span></div></div>
    <div class="well"><pre class="prompt">${esc(e.renders["claude-code"]?.prompt ?? "")}</pre></div>
    <div class="card-foot">${cardFootHtml(e, "claude-code")}</div></div>`;
}

/** A few lines around the first added term, with its explanation open. */
function termHtml(e: PromptExample, target: string): string {
  const prompt = e.renders[target]?.prompt ?? "";
  const term = e.terms[0];
  if (!term) throw new Error(`${e.id} has no added term to show`);
  // The sentence that applies the term appears in the prompt verbatim; show just that.
  let excerpt = term.use && prompt.includes(term.use) ? term.use : "";
  if (!excerpt) {
    const lines = prompt.split("\n");
    const at = lines.findIndex((l) => l.toLowerCase().includes(term.term.toLowerCase()));
    excerpt = lines.slice(Math.max(0, at - 1), at + 1).join("\n");
  }
  const body = segments(excerpt, [term])
    .map((s) =>
      s.term
        ? `<span class="term" aria-describedby="g-figure"><span class="t">${esc(s.text)}</span></span>`
        : esc(s.text),
    )
    .join("");
  return `<p class="said-line"><span class="label">You said</span>“${esc(e.utterance)}”</p>
    <div class="card"><div class="card-head"><div class="status">${markSvg(18)}<span>${esc(e.repo.name)} · Cursor</span></div></div>
    <div class="well"><pre class="prompt">${body}</pre>${glossHtml(term, "g-figure").replace('role="tooltip" ', "")}</div></div>`;
}

async function bundleCss(): Promise<string> {
  const result = await Bun.build({
    entrypoints: [join(HERE, "src/styles/index.css")],
    minify: true,
    external: ["/assets/*"],
  });
  if (!result.success) throw new AggregateError(result.logs, "CSS build failed");
  const out = result.outputs[0];
  if (!out) throw new Error("CSS build produced nothing");
  return out.text();
}

async function bundleJs(): Promise<{ name: string; code: string }> {
  const result = await Bun.build({
    entrypoints: [join(HERE, "src/main.ts")],
    minify: true,
    target: "browser",
    naming: "[name].[hash].[ext]",
  });
  if (!result.success) throw new AggregateError(result.logs, "JS build failed");
  const out = result.outputs[0];
  if (!out) throw new Error("JS build produced nothing");
  return { name: out.path.replace(/^\.\//, ""), code: await out.text() };
}

export async function build(outDir = REPO): Promise<{ html: string; js: string; jsPath: string }> {
  const examples = parseExamples(data);
  const first = examples[0];
  if (!first) throw new Error("examples.json is empty");
  const [css, js] = await Promise.all([bundleCss(), bundleJs()]);
  const logo = lockup();

  const slots: Record<string, string> = {
    styles: `<style>${css}</style>`,
    lockup: logo,
    markbig: markSvg(56),
    model: esc(source.label),
    tabs: exampleTabsHtml(examples, first.id),
    demo: demoHtml(first, first.agent),
    followup: followupHtml(asPrompt(find(examples, "pool-hall-followup"))),
    formats: formatsHtml(asPrompt(find(examples, "pool-hall"))),
    term: termHtml(asPrompt(find(examples, "platformer-jump")), "cursor"),
    script: `<script type="module" src="/assets/${js.name}"></script>`,
  };
  const template = readFileSync(join(HERE, "src/index.html"), "utf8");
  const html = template.replace(/<!-- @(\w+) -->/g, (_, key: string) => {
    const value = slots[key];
    if (value === undefined) throw new Error(`index.html: unknown slot @${key}`);
    return value;
  });

  // Never clear outDir: it is usually the repo root. Only replace what this build owns.
  const assets = join(outDir, "assets");
  mkdirSync(assets, { recursive: true });
  for (const f of readdirSync(assets)) if (/^main\.[\w-]+\.js$/.test(f)) rmSync(join(assets, f));
  cpSync(join(HERE, "public"), outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), html);
  writeFileSync(join(assets, js.name), js.code);
  return { html, js: js.code, jsPath: `assets/${js.name}` };
}

if (import.meta.main) {
  const run = async () => {
    const t = performance.now();
    const { html, js } = await build();
    console.log(
      `built in ${Math.round(performance.now() - t)} ms · html ${html.length} B · js ${js.length} B`,
    );
  };
  await run();
  if (process.argv.includes("--watch")) {
    let pending: ReturnType<typeof setTimeout> | undefined;
    watch(join(HERE, "src"), { recursive: true }, () => {
      clearTimeout(pending);
      pending = setTimeout(() => run().catch((e: unknown) => console.error(e)), 50);
    });
  }
}
