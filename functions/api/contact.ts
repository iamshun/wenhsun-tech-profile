interface Env {
  CONTACT_TELEGRAM_BOT_TOKEN?: string;
  CONTACT_TELEGRAM_CHAT_ID?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_TARGET_USER_ID?: string;
  TURNSTILE_SECRET_KEY?: string;
  RL?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}

const MAX_BODY_BYTES = 12_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const rateMap = new Map<string, { count: number; resetAt: number }>();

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

function textValue(value: unknown, max = 800) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
}

function clientIp(request: Request) {
  return String(request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown')
    .split(',')[0]
    .trim();
}

function checkMemoryRate(ip: string) {
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, resetAt: now + WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + WINDOW_MS;
  }
  entry.count += 1;
  rateMap.set(ip, entry);
  return entry.count <= MAX_REQUESTS_PER_WINDOW;
}

async function checkKvRate(env: Env, ip: string) {
  if (!env.RL) return true;
  const key = `contact:${ip}`;
  if (await env.RL.get(key)) return false;
  await env.RL.put(key, '1', { expirationTtl: 60 });
  return true;
}

async function readJsonBody(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) throw Object.assign(new Error('Body too large'), { status: 413 });
  try {
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

function validateOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const requestUrl = new URL(request.url);
  try {
    const originUrl = new URL(origin);
    return originUrl.hostname === requestUrl.hostname || originUrl.hostname === 'andy.tothetenniscourt.com' || originUrl.hostname.endsWith('.pages.dev');
  } catch {
    return false;
  }
}

async function verifyTurnstile(secret: string | undefined, token: string, ip: string) {
  if (!secret || !token) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  const result = (await response.json().catch(() => ({}))) as { success?: boolean };
  return result.success === true;
}

async function sendTelegram(env: Env, message: string) {
  const token = env.TELEGRAM_BOT_TOKEN || env.CONTACT_TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_TARGET_USER_ID || env.CONTACT_TELEGRAM_CHAT_ID || '8565730752';
  if (!token) throw Object.assign(new Error('Telegram notification is not configured'), { publicCode: 'telegram_not_configured' });

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: message.slice(0, 3900), disable_web_page_preview: true }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('Telegram send failed', response.status, detail.slice(0, 300));
    throw Object.assign(new Error('Telegram send failed'), { publicCode: 'telegram_send_failed' });
  }
}

function formatContactMessage(data: Record<string, unknown>, ip: string) {
  const name = textValue(data.name, 120);
  const email = textValue(data.email, 180);
  const need = textValue(data.need, 120);
  const type = textValue(data.type, 120);
  const remote = textValue(data.remote, 120);
  const message = textValue(data.message, 1200);

  return [
    '📩 Andy Hsu 新合作詢問',
    '',
    `姓名 / 公司：${name || '(未填)'}`,
    `Email：${email || '(未填)'}`,
    `合作需求：${need || '(未填)'}`,
    `合作型態：${type || '(未填)'}`,
    `是否可全遠端：${remote || '(未填)'}`,
    '',
    '訊息：',
    message || '(未填)',
    '',
    `來源 IP：${ip}`,
    `時間：${new Date().toISOString()}`,
  ].join('\n');
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return json(415, { ok: false, error: 'json_required' });
  if (!validateOrigin(request)) return json(403, { ok: false, error: 'origin_not_allowed' });

  const ip = clientIp(request);
  if (!checkMemoryRate(ip) || !(await checkKvRate(env, ip))) return json(429, { ok: false, error: 'rate_limited' });

  try {
    const body = await readJsonBody(request);
    if (textValue(body.website, 200)) return json(200, { ok: true });

    const turnstileToken = textValue(body['cf-turnstile-response'], 4096);
    if (!(await verifyTurnstile(env.TURNSTILE_SECRET_KEY, turnstileToken, ip))) return json(403, { ok: false, error: 'captcha_failed' });

    const name = textValue(body.name, 120);
    const email = textValue(body.email, 180);
    const message = textValue(body.message, 1200);
    if (!name || !message) return json(400, { ok: false, error: 'missing_required_fields' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { ok: false, error: 'invalid_email' });

    await sendTelegram(env, formatContactMessage({ ...body, name, email, message }, ip));
    return json(200, { ok: true, message: '已收到，謝謝。我會盡快回覆。' });
  } catch (error) {
    const status = (error as { status?: number })?.status || 500;
    const publicCode = (error as { publicCode?: string })?.publicCode || (status === 400 ? 'bad_request' : 'send_failed');
    console.error('contact api error', publicCode, (error as Error)?.message || error);
    return json(status, { ok: false, error: publicCode });
  }
};

export const onRequestGet: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPut: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestDelete: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPatch: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
