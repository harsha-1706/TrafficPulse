import pg from 'pg';

const TIMESTAMPTZ_OID = 1184;
const TIMESTAMP_OID = 1114;

// Preserve ISO-8601 UTC string formatting consistent with REST DTO expectations.
pg.types.setTypeParser(TIMESTAMPTZ_OID, (val) => (val === null ? null : new Date(val).toISOString()));
pg.types.setTypeParser(TIMESTAMP_OID, (val) => (val === null ? null : new Date(`${val}Z`).toISOString()));

/**
 * Normalizes Neon SSL parameters so pg uses strict TLS verification cleanly
 * without legacy alias deprecation warnings when sslmode=require is supplied.
 */
function normalizePoolConnectionString(rawUrl) {
  const parsed = new URL(rawUrl);
  const sslMode = parsed.searchParams.get('sslmode');
  if (parsed.hostname.endsWith('.neon.tech') && (!sslMode || sslMode === 'require')) {
    parsed.searchParams.set('sslmode', 'verify-full');
  }
  return parsed.toString();
}

/**
 * Creates a pooled PostgreSQL client backed by Neon's pooled DATABASE_URL.
 * Does not open a socket until the first query; throws if DATABASE_URL is missing.
 *
 * @param {{ databaseUrl?: string | null, isServerless?: boolean, nodeEnv?: string }} config
 */
export function createDbPool(config) {
  const rawDatabaseUrl = config?.databaseUrl ? String(config.databaseUrl).trim() : '';
  if (!rawDatabaseUrl) {
    throw new Error('PostgreSQL pool requires DATABASE_URL to be configured.');
  }

  const connectionString = normalizePoolConnectionString(rawDatabaseUrl);
  const maxConnections = config?.isServerless ? 5 : 10;

  const pool = new pg.Pool({
    connectionString,
    max: maxConnections,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: Boolean(config?.isServerless || config?.nodeEnv === 'test'),
  });

  pool.on('error', (err) => {
    console.error(`[trafficpulse-db] Idle client error (${err?.code || 'UNKNOWN'}).`);
  });

  return pool;
}

/**
 * Gracefully drains and closes an active PostgreSQL connection pool.
 *
 * @param {import('pg').Pool | null | undefined} dbPool
 */
export async function closeDbPool(dbPool) {
  if (dbPool && typeof dbPool.end === 'function') {
    await dbPool.end();
  }
}
