import { expect, test } from "bun:test";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "./build.ts";

test("the site builds into one complete page with a small script and no third-party requests", async () => {
  const out = mkdtempSync(join(tmpdir(), "sotto-web-"));
  try {
    const { html, js, jsPath } = await build(out);
    expect(html).not.toContain("<!-- @");
    expect(html).toContain('lang="en"');
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1);
    // Downloads (and the canonical URL) are the only off-site links; nothing is loaded from another origin.
    const external = [...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1] ?? "");
    for (const url of external) {
      expect(
        url === "https://sottovoice.online/" ||
          url.startsWith("https://github.com/rayhankhilji/sotto-app/releases/latest/download/"),
      ).toBe(true);
    }
    expect(html).toContain("releases/latest/download/Sotto-AppleSilicon.dmg");
    expect(html).toContain("releases/latest/download/Sotto-Intel.dmg");
    expect(html).not.toMatch(/@import|fonts\.googleapis|<script(?![^>]*type="module" src="\/assets\/main\.)/);
    // Lean budget (design/DIRECTION-v2.md): all of the page's script under 12 KB gzipped.
    expect(Bun.gzipSync(new TextEncoder().encode(js)).length).toBeLessThan(12_000);
    // No data is bundled into the script: the demos read the page.
    expect(js).not.toContain("pool hall");
    // Every demo is drawn in its final state, so the page reads without JavaScript.
    expect(html).toContain("volumetric lighting");
    expect(html).toContain("&lt;goal&gt;");
    expect(html).toContain("## Task");
    expect(html).toMatch(/<textPath[^>]*>ok so the pool hall scene/);
    const files = readdirSync(out, { recursive: true }).map(String);
    for (const f of [
      "index.html",
      "favicon.svg",
      "favicon.ico",
      "apple-touch-icon.png",
      "assets/og.png",
      jsPath,
    ]) {
      expect(files).toContain(f);
    }
    for (const f of ["HostGrotesk-Variable.woff2", "SplineSansMono-Variable.woff2"]) {
      expect(files).toContain(`assets/fonts/${f}`);
      expect(html).toContain(`/assets/fonts/${f}`);
    }
    // Every image the page draws inline has a text alternative or is hidden from assistive tech.
    for (const svg of html.match(/<svg[^>]*>/g) ?? []) expect(svg).toMatch(/aria-hidden="true"|role="img"/);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
