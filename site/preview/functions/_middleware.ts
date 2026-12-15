/**
 * Password gate for the site preview on Cloudflare Pages (project "sotto-site").
 * Every path needs HTTP Basic auth: user "sotto", password in the AUTH_PASSWORD secret. The one exception is
 * /robots.txt, which only says "Disallow: /". Fails closed when the secret is missing. Nothing is logged.
 * Adapted from the gate used for the private teardown copy.
 */
const USER = "sotto";
const NOINDEX = "noindex, nofollow, noarchive";

interface Context {
  request: Request;
  env: { AUTH_PASSWORD?: string };
  next: () => Promise<Response>;
}

async function digest(s: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
}

/** Compares fixed-length digests so timing doesn't reveal how much of the password matched. */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

function deny(status: number, body: string, extra: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": NOINDEX,
      ...extra,
    },
  });
}

async function authorised(header: string | null, expected: string): Promise<boolean> {
  if (!header?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = atob(header.slice(6).trim());
  } catch {
    return false;
  }
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  const [user, pass] = await Promise.all([
    safeEqual(decoded.slice(0, i), USER),
    safeEqual(decoded.slice(i + 1), expected),
  ]);
  return user && pass;
}

export async function onRequest({ request, env, next }: Context): Promise<Response> {
  if (new URL(request.url).pathname === "/robots.txt") {
    return new Response("User-agent: *\nDisallow: /\n", {
      headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": NOINDEX },
    });
  }
  const expected = env.AUTH_PASSWORD;
  if (!expected) return deny(503, "Gate not configured.");
  if (!(await authorised(request.headers.get("authorization"), expected))) {
    return deny(401, "Authentication required.", {
      "www-authenticate": 'Basic realm="Sotto preview", charset="UTF-8"',
    });
  }
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set("x-robots-tag", NOINDEX);
  out.headers.set("cache-control", "private, no-store");
  return out;
}
