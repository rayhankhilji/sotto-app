import { describe, expect, test } from "bun:test";
import { onRequest } from "./functions/_middleware.ts";

const PASSWORD = "correct horse";
const basic = (user: string, pass: string) => `Basic ${btoa(`${user}:${pass}`)}`;
const call = (path: string, auth?: string, env: { AUTH_PASSWORD?: string } = { AUTH_PASSWORD: PASSWORD }) =>
  onRequest({
    request: new Request(`https://preview.example/${path}`, { headers: auth ? { authorization: auth } : {} }),
    env,
    next: async () => new Response("the site", { headers: { "cache-control": "public, max-age=60" } }),
  });

describe("preview gate", () => {
  test("asks for credentials when none are sent", async () => {
    const res = await call("");
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toStartWith("Basic ");
    expect(res.headers.get("x-robots-tag")).toContain("noindex");
    expect(await res.text()).not.toContain("the site");
  });

  test("refuses a wrong password, a wrong user and garbage", async () => {
    for (const auth of [
      basic("sotto", "nope"),
      basic("admin", PASSWORD),
      "Basic !!!",
      "Bearer x",
      basic("sotto", ""),
    ]) {
      expect((await call("index.html", auth)).status).toBe(401);
    }
  });

  test("serves every path with the right credentials, marked noindex and uncached", async () => {
    const res = await call("fonts/x.woff2", basic("sotto", PASSWORD));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("the site");
    expect(res.headers.get("x-robots-tag")).toContain("noindex");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  test("fails closed when the secret is missing", async () => {
    expect((await call("", basic("sotto", ""), {})).status).toBe(503);
  });

  test("robots.txt disallows everything without credentials", async () => {
    const res = await call("robots.txt");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Disallow: /");
  });
});
