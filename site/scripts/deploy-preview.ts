/**
 * Deploys a password-gated preview of the site to the Cloudflare Pages project "sotto-site" (a preview branch,
 * never production). Every path asks for HTTP Basic auth (user "sotto"); robots.txt disallows everything and
 * every response is marked noindex. See site/preview/functions/_middleware.ts.
 *
 *   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… SITE_PASSWORD_FILE=/path/to/password.txt \
 *     bun site/scripts/deploy-preview.ts
 *
 * The password is read from the file and sent only to Cloudflare as an encrypted project secret. It is never
 * printed or written anywhere else.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "../build.ts";

const PROJECT = "sotto-site";
const BRANCH = "preview";
const API = "https://api.cloudflare.com/client/v4";

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

const token = need("CLOUDFLARE_API_TOKEN");
const account = need("CLOUDFLARE_ACCOUNT_ID");
const password = readFileSync(need("SITE_PASSWORD_FILE"), "utf8").trim();
if (password.length < 16) throw new Error("the preview password should be at least 16 characters");

async function cf(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ success: boolean; errors: unknown[] }> {
  const res = await fetch(`${API}/accounts/${account}/pages/projects${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return (await res.json()) as { success: boolean; errors: unknown[] };
}

// Create the project once. Only this script's own project is ever touched.
if (!(await cf("GET", `/${PROJECT}`)).success) {
  const created = await cf("POST", "", { name: PROJECT, production_branch: "main" });
  if (!created.success) throw new Error(`could not create ${PROJECT}: ${JSON.stringify(created.errors)}`);
  console.log(`created Pages project ${PROJECT}`);
}

// The gate fails closed without AUTH_PASSWORD, so set it for preview (and production, should it ever be used).
const secret = { AUTH_PASSWORD: { type: "secret_text", value: password } };
const patched = await cf("PATCH", `/${PROJECT}`, {
  deployment_configs: { preview: { env_vars: secret }, production: { env_vars: secret } },
});
if (!patched.success) throw new Error(`could not set the password secret: ${JSON.stringify(patched.errors)}`);

const stage = mkdtempSync(join(tmpdir(), "sotto-site-"));
try {
  const out = join(stage, "dist");
  await build(out);
  cpSync(join(import.meta.dir, "../preview/functions"), join(stage, "functions"), { recursive: true });
  const deploy = Bun.spawnSync(
    [
      "bunx",
      "wrangler@4",
      "pages",
      "deploy",
      out,
      "--project-name",
      PROJECT,
      "--branch",
      BRANCH,
      "--commit-dirty=true",
    ],
    { cwd: stage, stdout: "inherit", stderr: "inherit", env: process.env },
  );
  if (deploy.exitCode !== 0) throw new Error("wrangler pages deploy failed");
  console.log(
    `preview: https://${BRANCH}.${PROJECT}.pages.dev (user "sotto", password in SITE_PASSWORD_FILE)`,
  );
} finally {
  rmSync(stage, { recursive: true, force: true });
}
