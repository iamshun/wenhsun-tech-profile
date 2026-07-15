interface Env {
  CONTACT_DB?: D1Database;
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

async function ensureCounterTable(db: D1Database) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS site_counters (
        key TEXT PRIMARY KEY,
        value INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      )`,
    )
    .run();
}

async function readCount(db: D1Database) {
  const row = await db
    .prepare('SELECT value FROM site_counters WHERE key = ?')
    .bind('page_views')
    .first<{ value: number }>();
  return Number(row?.value || 0);
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  if (!env.CONTACT_DB) return json(503, { ok: false, error: 'counter_not_configured' });

  try {
    await ensureCounterTable(env.CONTACT_DB);
    const count = await readCount(env.CONTACT_DB);
    return json(200, { ok: true, count });
  } catch (error) {
    console.error('view count read error', (error as Error)?.message || error);
    return json(500, { ok: false, error: 'counter_read_failed' });
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ env }) => {
  if (!env.CONTACT_DB) return json(503, { ok: false, error: 'counter_not_configured' });

  try {
    await ensureCounterTable(env.CONTACT_DB);
    await env.CONTACT_DB
      .prepare(
        `INSERT INTO site_counters (key, value, updated_at)
         VALUES (?, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
         ON CONFLICT(key) DO UPDATE SET
           value = value + 1,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
      )
      .bind('page_views')
      .run();

    const count = await readCount(env.CONTACT_DB);
    return json(200, { ok: true, count });
  } catch (error) {
    console.error('view count update error', (error as Error)?.message || error);
    return json(500, { ok: false, error: 'counter_update_failed' });
  }
};

export const onRequestPut: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestDelete: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
export const onRequestPatch: PagesFunction<Env> = async () => json(405, { ok: false, error: 'method_not_allowed' });
