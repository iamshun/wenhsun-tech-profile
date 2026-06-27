interface Env {
  TURNSTILE_SECRET_KEY?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request }) => {
  const body = await request.json().catch(() => ({}));

  // Reserved for production contact handling.
  // Add server-side validation, Turnstile verification, rate limit and safe notification handling here.
  return Response.json({
    ok: true,
    mode: 'mock',
    message: '已收到 mock contact request。正式版請加入 Turnstile、rate limit 與後端環境變數。',
    received: Object.keys((body ?? {}) as Record<string, unknown>),
  });
};

export const onRequestGet: PagesFunction<Env> = async () => Response.json({ ok: true, mode: 'mock' });
