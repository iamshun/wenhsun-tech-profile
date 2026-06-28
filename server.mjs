import { createServer } from 'node:http';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const PORT = Number(process.env.PORT || 8080);
const DIST = join(process.cwd(), 'dist');
const TELEGRAM_BOT_TOKEN = process.env.CONTACT_TELEGRAM_BOT_TOKEN || process.env.WENHSUN_TELEGRAM_BOT_TOKEN || process.env.SITE_TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_CHAT_ID = process.env.CONTACT_TELEGRAM_CHAT_ID || process.env.TELEGRAM_CONTACT_CHAT_ID || process.env.TELEGRAM_DM_ALLOW_FROM || '8565730752';
const SITE_ORIGIN = process.env.SITE_ORIGIN || 'https://tools.tothetenniscourt.com';
const MAX_BODY_BYTES = 12_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const rateMap = new Map();

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};

function json(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

function textValue(value, max = 800) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
}

function clientIp(req) {
  return String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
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
  return entry.count <= MAX_REQUESTS_PER_WINDOW;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let raw = '';
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Body too large'), { status: 413 }));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

async function sendTelegram(message) {
  if (!TELEGRAM_BOT_TOKEN) throw Object.assign(new Error('Telegram notification is not configured'), { publicCode: 'telegram_not_configured' });
  const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: message.slice(0, 3900),
      disable_web_page_preview: true,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('Telegram send failed', response.status, detail.slice(0, 300));
    throw Object.assign(new Error('Telegram send failed'), { publicCode: 'telegram_send_failed' });
  }
}

function formatContactMessage(data, ip) {
  const name = textValue(data.name, 120);
  const email = textValue(data.email, 180);
  const need = textValue(data.need, 120);
  const type = textValue(data.type, 120);
  const remote = textValue(data.remote, 120);
  const message = textValue(data.message, 1200);
  return [
    '📩 wenhsun-tech-profile 新合作詢問',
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

async function handleContact(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method_not_allowed' });
  const contentType = String(req.headers['content-type'] || '');
  if (!contentType.includes('application/json')) return json(res, 415, { ok: false, error: 'json_required' });

  const origin = String(req.headers.origin || '');
  if (origin && origin !== SITE_ORIGIN && !origin.endsWith('.tothetenniscourt.com')) {
    return json(res, 403, { ok: false, error: 'origin_not_allowed' });
  }

  const ip = clientIp(req);
  if (!checkRate(ip)) return json(res, 429, { ok: false, error: 'rate_limited' });

  try {
    const body = await readJsonBody(req);
    if (textValue(body.website, 200)) return json(res, 200, { ok: true }); // honeypot

    const name = textValue(body.name, 120);
    const email = textValue(body.email, 180);
    const message = textValue(body.message, 1200);
    if (!name || !message) return json(res, 400, { ok: false, error: 'missing_required_fields' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { ok: false, error: 'invalid_email' });

    await sendTelegram(formatContactMessage({ ...body, name, email, message }, ip));
    return json(res, 200, { ok: true, message: '已收到，謝謝。我會盡快回覆。' });
  } catch (error) {
    const status = error?.status || 500;
    const publicCode = error?.publicCode || (status === 400 ? 'bad_request' : 'send_failed');
    console.error('contact api error', publicCode, error?.message || error);
    return json(res, status, { ok: false, error: publicCode });
  }
}

function stripSitePrefix(pathname) {
  return pathname
    .replace(/^\/debug-sites\/[^/]+\/?/, '/')
    .replace(/^\/sites\/[^/]+\/?/, '/');
}

async function serveStatic(_req, res, pathname) {
  let clean = stripSitePrefix(pathname);
  if (clean === '/' || clean === '') clean = '/index.html';
  if (clean.endsWith('/')) clean += 'index.html';
  const normalized = normalize(clean).replace(/^([.][.][/\\])+/, '');
  const filePath = join(DIST, normalized);
  if (!filePath.startsWith(DIST)) return json(res, 403, { ok: false, error: 'forbidden' });
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error('not file');
    const type = mime[extname(filePath)] || 'application/octet-stream';
    res.writeHead(200, {
      'content-type': type,
      'cache-control': type.includes('text/html') ? 'no-cache' : 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    });
    createReadStream(filePath).pipe(res);
  } catch {
    const fallback = join(DIST, 'index.html');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
    createReadStream(fallback).pipe(res);
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const stripped = stripSitePrefix(url.pathname);
  if (stripped === '/api/contact') return handleContact(req, res);
  if (stripped === '/api/health') return json(res, 200, { ok: true, telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN) });
  return serveStatic(req, res, url.pathname);
}).listen(PORT, '0.0.0.0', () => {
  console.log(`wenhsun-tech-profile server listening on ${PORT}`);
});
