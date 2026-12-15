// Renders site/public/assets/og.png (1200×630), the link preview card, with the site's own fonts and lockup.
// Run: node site/scripts/og.cjs   (uses the preinstalled Playwright Chromium)
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const SITE = path.join(__dirname, "..");
const font = (f) =>
  `data:font/woff2;base64,${fs.readFileSync(path.join(SITE, "public/assets/fonts", f)).toString("base64")}`;
const lockup = fs.readFileSync(path.join(SITE, "src/lockup.svg"), "utf8");

const html = `<!doctype html><html><head><style>
@font-face { font-family: Host; src: url(${font("HostGrotesk-Variable.woff2")}); font-weight: 300 800; }
@font-face { font-family: Mono; src: url(${font("SplineSansMono-Variable.woff2")}); font-weight: 300 700; }
html, body { margin: 0; width: 1200px; height: 630px; background: #f7f7f6; color: #0f1013; font-family: Host; }
.in { position: absolute; inset: 72px 80px; display: flex; flex-direction: column; }
.logo svg { height: 40px; width: auto; }
h1 { margin: auto 0 0; font-size: 88px; line-height: 0.98; letter-spacing: -0.035em; font-weight: 600; }
h1 .loose { color: #67696e; font-weight: 500; }
p { margin: 28px 0 0; font: 400 22px/1.4 Mono; color: #5c5e63; }
</style></head><body><div class="in">
<div class="logo">${lockup}</div>
<h1><span class="loose">Say it loosely.</span><br>Send it precisely.</h1>
<p>Ramble at your Mac. Get the prompt a specialist would write,<br>for Claude Code, Codex, Cursor or Gemini CLI.</p>
</div></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(SITE, "public/assets/og.png") });
  await browser.close();
  console.log("wrote site/public/assets/og.png");
})();
