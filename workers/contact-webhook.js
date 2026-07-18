const ALLOWED_ORIGINS = new Set([
  'https://iamshun.github.io',
  'http://localhost:4321',
  'http://127.0.0.1:4321',
]);

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const VIEW_COUNT_KEY = 'andy-profile-views';
const rateMap = new Map();

function isAllowedOrigin(origin) {
  return !origin || ALLOWED_ORIGINS.has(origin);
}

function corsHeaders(origin) {
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://iamshun.github.io';
  return {
    'access-control-allow-origin': allowOrigin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, accept',
    'vary': 'Origin',
  };
}

function json(status, body, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function textValue(value, max = 800) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
}

function clientIp(request) {
  return String(request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
}

function checkRate(ip) {
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, resetAt: now + WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + WINDOW_MS;
  }
  entry.count += 1;
  rateMap.set(ip, entry);
  return entry.count <= MAX_REQUESTS;
}

function contactPayload(data) {
  return {
    name: textValue(data.name, 120),
    email: textValue(data.email, 180),
    need: textValue(data.need, 120),
    type: textValue(data.type, 120),
    remote: textValue(data.remote, 120),
    message: textValue(data.message, 1200),
    website: textValue(data.website, 200),
  };
}

function formatDiscordMessage(data, ip) {
  return [
    '📩 Andy Hsu 新合作詢問',
    '',
    '姓名 / 公司：' + (data.name || '(未填)'),
    'Email：' + (data.email || '(未填)'),
    '合作需求：' + (data.need || '(未填)'),
    '合作型態：' + (data.type || '(未填)'),
    '是否可全遠端：' + (data.remote || '(未填)'),
    '',
    '訊息：',
    data.message || '(未填)',
    '',
    '來源 IP：' + ip,
    '時間：' + new Date().toISOString(),
  ].join('\n');
}

async function readJson(request) {
  const raw = await request.text();
  if (raw.length > 12_000) throw Object.assign(new Error('body_too_large'), { status: 413 });
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    throw Object.assign(new Error('invalid_json'), { status: 400 });
  }
}

async function handleViewCount(request, env, origin) {
  if (request.method !== 'GET' && request.method !== 'POST') return json(405, { ok: false, error: 'method_not_allowed' }, origin);
  if (!env.VIEW_COUNTER) return json(500, { ok: false, error: 'counter_not_configured' }, origin);

  const current = Number((await env.VIEW_COUNTER.get(VIEW_COUNT_KEY)) || '0') || 0;
  const count = request.method === 'POST' ? current + 1 : current;
  if (request.method === 'POST') await env.VIEW_COUNTER.put(VIEW_COUNT_KEY, String(count));
  return json(200, { ok: true, count }, origin);
}

async function handleContact(request, env, origin) {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'method_not_allowed' }, origin);
  if (!env.DISCORD_WEBHOOK_URL) return json(500, { ok: false, error: 'webhook_not_configured' }, origin);

  const ip = clientIp(request);
  if (!checkRate(ip)) return json(429, { ok: false, error: 'rate_limited' }, origin);

  try {
    const payload = contactPayload(await readJson(request));
    if (payload.website) return json(200, { ok: true }, origin);
    if (!payload.name || !payload.message) return json(400, { ok: false, error: 'missing_required_fields' }, origin);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) return json(400, { ok: false, error: 'invalid_email' }, origin);

    const response = await fetch(env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'Andy Profile Contact',
        content: formatDiscordMessage(payload, ip).slice(0, 1900),
        allowed_mentions: { parse: [] },
      }),
    });

    if (!response.ok) {
      console.error('Discord webhook failed', response.status, (await response.text().catch(() => '')).slice(0, 300));
      return json(502, { ok: false, error: 'discord_send_failed' }, origin);
    }

    return json(200, { ok: true, message: '已收到，謝謝。我會盡快回覆。' }, origin);
  } catch (error) {
    const status = error && typeof error.status === 'number' ? error.status : 500;
    console.error('contact worker error', error && error.message ? error.message : error);
    return json(status, { ok: false, error: status === 400 ? 'bad_request' : 'send_failed' }, origin);
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (!isAllowedOrigin(origin)) return json(403, { ok: false, error: 'origin_not_allowed' }, origin);

    const path = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
    if (path === '/view-count') return handleViewCount(request, env, origin);
    if (path === '/' || path === '/contact') return handleContact(request, env, origin);
    return json(404, { ok: false, error: 'not_found' }, origin);
  },
};
