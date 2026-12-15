# Sotto

Say it loosely. Send it precisely. Hold a key and ramble while you work in Claude Code, Codex, Cursor or
Gemini CLI. Sotto reads your repo, works out what you mean, and writes the prompt a specialist would, for the
model on the other end.

**Website:** https://sottovoice.online

## Download

- [Apple silicon](https://github.com/rayhankhilji/sotto-app/releases/latest/download/Sotto-AppleSilicon.dmg)
- [Intel](https://github.com/rayhankhilji/sotto-app/releases/latest/download/Sotto-Intel.dmg)

Requires macOS 26 or later. Free with a local model (Ollama, LM Studio) or your own API key, or use Sotto
Cloud's free tier.

## This repo

It hosts the release downloads and the website. Vercel serves the repo root as static files (`vercel.json`:
`cleanUrls`, security and cache headers; `.vercelignore` keeps `site/` out). There is no build step at deploy
time: the built files are committed.

```
index.html, assets/, favicon.*   the built site (generated, committed)
site/src/                        page template, styles, demo logic (plain HTML/CSS + one small TS module)
site/src/data/examples.json      real compiler output for the hero demo (copied from the Sotto monorepo)
site/build.ts                    builds into the repo root
site/sync.ts                     copies tokens, fonts, favicons, lockup and examples from the monorepo
site/preview/                    password gate for the Cloudflare Pages preview (not used by Vercel)
site/scripts/                    og.png renderer, preview deploy
```

Working on the site (needs [Bun](https://bun.sh)):

```sh
bun install
bun site/sync.ts ../sotto     # only when design tokens, fonts, icons or examples changed in the monorepo
bun site/build.ts             # or: bun site/build.ts --watch, then serve the repo root
bun run check                 # typecheck, lint, tests
```

Commit the built files with the source change. There is deliberately no `build` script in `package.json`, so
Vercel never tries to build: it serves what is committed. To share a private preview before merging:
`SITE_PASSWORD_FILE=… bun site/scripts/deploy-preview.ts` (Cloudflare Pages project `sotto-site`, branch
`preview`, HTTP Basic auth, noindex).

The fonts, Host Grotesk and Spline Sans Mono, are under the SIL Open Font License (`assets/fonts/*-OFL.txt`).
