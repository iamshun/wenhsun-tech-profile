interface Env {
  CONTACT_TELEGRAM_BOT_TOKEN?: string;
  CONTACT_TELEGRAM_CHAT_ID?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_TARGET_USER_ID?: string;
  TURNSTILE_SECRET_KEY?: string;
  CONTACT_DB?: D1Database;
  RL?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}

const MAX_BODY_BYTES = 12_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const RETRY_BATCH_SIZE = 3;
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

type ContactPayload = {
  name: string;
  email: string;
  need: string;
  type: string;
  remote: string;
  message: string;
};

type StoredContact = ContactPayload & {
  id: string;
  ip: string;
  message_text: string;
  attempts: number;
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

function contactPayload(data: Record<string, unknown>): ContactPayload {
  return {
    name: textValue(data.name, 120),
    email: textValue(data.email, 180),
    need: textValue(data.need, 120),
    type: textValue(data.type, 120),
    remote: textValue(data.remote, 120),
    message: textValue(data.message, 1200),
  };
}

function formatContactMessage(data: ContactPayload, ip: string, submittedAt = new Date().toISOString()) {
  return [
    '📩 Andy Hsu 新合作詢問',
    '',
    `姓名 / 公司：${data.name || '(未填)'}`,
    `Email：${data.email || '(未填)'}`,
    `合作需求：${data.need || '(未填)'}`,
    `合作型態：${data.type || '(未填)'}`,
    `是否可全遠端：${data.remote || '(未填)'}`,
    '',
    '訊息：',
    data.message || '(未填)',
    '',
    `來源 IP：${ip}`,
    `時間：${submittedAt}`,
  ].join('\n');
}

async function ensureContactTable(db: D1Database) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS contact_messages (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed')),
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        ip TEXT,
        name TEXT,
        email TEXT,
        need TEXT,
        type TEXT,
        remote TEXT,
        message TEXT,
        telegram_text TEXT NOT NULL
      )`,
    )
    .run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_contact_messages_status_updated ON contact_messages(status, updated_at)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at DESC)').run();
}

async function storeContact(env: Env, payload: ContactPayload, ip: string, telegramText: string) {
  if (!env.CONTACT_DB) return null;
  const id = crypto.randomUUID();
  await ensureContactTable(env.CONTACT_DB);
  await env.CONTACT_DB.prepare(
    `INSERT INTO contact_messages (id, status, ip, name, email, need, type, remote, message, telegram_text)
     VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, ip, payload.name, payload.email, payload.need, payload.type, payload.remote, payload.message, telegramText)
    .run();
  return id;
}

async function markContact(env: Env, id: string | null, status: 'sent' | 'failed', error?: unknown) {
  if (!env.CONTACT_DB || !id) return;
  const lastError = error ? String((error as Error)?.message || error).slice(0, 500) : null;
  await env.CONTACT_DB.prepare(
    `UPDATE contact_messages
     SET status = ?, attempts = attempts + 1, last_error = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = ?`,
  )
    .bind(status, lastError, id)
    .run();
}

async function retryStoredContacts(env: Env, excludeId?: string | null) {
  if (!env.CONTACT_DB) return;
  try {
    await ensureContactTable(env.CONTACT_DB);
    const query = excludeId
      ? `SELECT id, telegram_text AS message_text, attempts FROM contact_messages
         WHERE status IN ('pending', 'failed') AND id <> ?
         ORDER BY updated_at ASC LIMIT ?`
      : `SELECT id, telegram_text AS message_text, attempts FROM contact_messages
         WHERE status IN ('pending', 'failed')
         ORDER BY updated_at ASC LIMIT ?`;
    const stmt = env.CONTACT_DB.prepare(query);
    const result = excludeId ? await stmt.bind(excludeId, RETRY_BATCH_SIZE).all<StoredContact>() : await stmt.bind(RETRY_BATCH_SIZE).all<StoredContact>();

    for (const row of result.results || []) {
      try {
        await sendTelegram(env, row.message_text);
        await markContact(env, row.id, 'sent');
      } catch (error) {
        await markContact(env, row.id, 'failed', error);
      }
    }
  } catch (error) {
    console.error('contact retry failed', (error as Error)?.message || error);
  }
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

    const payload = contactPayload(body);
    if (!payload.name || !payload.message) return json(400, { ok: false, error: 'missing_required_fields' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) return json(400, { ok: false, error: 'invalid_email' });

    const telegramText = formatContactMessage(payload, ip);
    let storedId: string | null = null;
    try {
      storedId = await storeContact(env, payload, ip, telegramText);
    } catch (error) {
      console.error('contact storage failed', (error as Error)?.message || error);
    }

    try {
      await sendTelegram(env, telegramText);
      await markContact(env, storedId, 'sent');
      await retryStoredContacts(env, storedId);
      return json(200, { ok: true, message: '已收到，謝謝。我會盡快回覆。' });
    } catch (error) {
      await markContact(env, storedId, 'failed', error);
      if (storedId) return json(200, { ok: true, message: '已收到，謝謝。我會盡快回覆。' });
      throw error;
    }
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
