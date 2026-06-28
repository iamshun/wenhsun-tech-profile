const securityHeaders = {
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
  return new Response(JSON.stringify(body), { status, headers: securityHeaders });
}

function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    return originUrl.hostname === requestUrl.hostname || originUrl.hostname === 'andy.tothetenniscourt.com' || originUrl.hostname.endsWith('.pages.dev');
  } catch {
    return false;
  }
}

export const onRequestPost: PagesFunction = async ({ request }) => {
  if (!sameOrigin(request)) return json(403, { ok: false, error: 'origin_not_allowed' });
  const body = (await request.json().catch(() => ({}))) as { message?: unknown };
  const received = typeof body.message === 'string' ? body.message.slice(0, 500) : null;
  return json(200, {
    ok: true,
    message: '目前僅就公開履歷回答，請點選左側預設問題，或到下方留下聯絡方式。',
    received,
  });
};

export const onRequestGet: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPut: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestDelete: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPatch: PagesFunction = async () => json(405, { ok: false, error: 'method_not_allowed' });
