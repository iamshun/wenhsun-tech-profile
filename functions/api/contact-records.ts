interface Env {
  CONTACT_DB?: D1Database;
  CONTACT_ADMIN_TOKEN?: string;
}

const securityHeaders = {
  'cache-control': 'no-store',
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'strict-transport-security': 'max-age=31536000; includeSubDomains; preload',
  'permissions-policy': 'geolocation=(), microphone=(), camera=()',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: securityHeaders });
}

function bearerToken(request: Request) {
  const authorization = request.headers.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || '';
}

function isAuthorized(request: Request, env: Env) {
  if (!env.CONTACT_ADMIN_TOKEN) return false;
  const url = new URL(request.url);
  const token = bearerToken(request) || url.searchParams.get('token') || '';
  return token === env.CONTACT_ADMIN_TOKEN;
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

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.CONTACT_DB) return json(503, { ok: false, error: 'contact_db_not_configured' });
  if (!isAuthorized(request, env)) return json(404, { ok: false, error: 'not_found' });

  await ensureContactTable(env.CONTACT_DB);
  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get('limit') || 25);
  const limit = Math.max(1, Math.min(Number.isFinite(rawLimit) ? rawLimit : 25, 50));
  const status = url.searchParams.get('status');

  const allowedStatuses = new Set(['pending', 'sent', 'failed']);
  const stmt = status && allowedStatuses.has(status)
    ? env.CONTACT_DB.prepare(
        `SELECT id, created_at, updated_at, status, attempts, last_error, ip, name, email, need, type, remote, message
         FROM contact_messages WHERE status = ? ORDER BY created_at DESC LIMIT ?`,
      ).bind(status, limit)
    : env.CONTACT_DB.prepare(
        `SELECT id, created_at, updated_at, status, attempts, last_error, ip, name, email, need, type, remote, message
         FROM contact_messages ORDER BY created_at DESC LIMIT ?`,
      ).bind(limit);

  const records = await stmt.all();
  return json(200, { ok: true, records: records.results || [] });
};

export const onRequestPost: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPut: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestDelete: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPatch: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
