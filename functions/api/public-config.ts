interface Env {
  PUBLIC_TURNSTILE_SITE_KEY?: string;
}

const headers = {
  'cache-control': 'no-store',
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'strict-transport-security': 'max-age=31536000; includeSubDomains; preload',
  'permissions-policy': 'geolocation=(), microphone=(), camera=()',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' https://challenges.cloudflare.com 'sha256-iXWZviHMggIiZLdwk7AfyDyplvNxQb9JhCOi3pOj8hM='; frame-src https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers });
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) =>
  json(200, { turnstileSiteKey: env.PUBLIC_TURNSTILE_SITE_KEY || '' });

export const onRequestPost: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPut: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestDelete: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPatch: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
