interface Env {
  OPENCLAW_CHAT_ENDPOINT?: string;
  OPENCLAW_CHAT_TOKEN?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request }) => {
  const body = await request.json().catch(() => ({}));

  // Reserved for OpenClaw endpoint integration.
  // Keep API tokens in Cloudflare Pages environment variables, never in frontend code.
  // Safety: only answer from public resume/profile data. Do not send email, delete data,
  // read private accounts, or perform external side effects from website chat mode.
  return Response.json({
    ok: true,
    mode: 'mock',
    message: '目前為 mock API。正式版只應使用公開履歷資料回答，且不得執行寄信、刪資料、讀取私人帳號等操作。',
    received: typeof (body as { message?: unknown })?.message === 'string' ? (body as { message: string }).message : null,
  });
};

export const onRequestGet: PagesFunction<Env> = async () => Response.json({ ok: true, mode: 'mock' });
