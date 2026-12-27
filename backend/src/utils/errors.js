/**
 * Creates a standardized application error with HTTP statusCode and machine code.
 *
 * @param {number} statusCode
 * @param {string} code
 * @param {string} message
 */
export function createAppError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

/**
 * Executes a PostgreSQL query/function via the configured pool while guarding
 * missing pools and sanitizing internal database/network errors before they
 * reach API callers.
 *
 * @template T
 * @param {import('pg').Pool | null} dbPool
 * @param {(pool: import('pg').Pool) => Promise<T>} runQuery
 * @param {string} [failureMessage]
 * @param {{ conflictMessage?: string }} [options]
 * @returns {Promise<T>}
 */
export async function executeDbQuery(
  dbPool,
  runQuery,
  failureMessage = 'Database query failed.',
  options = {},
) {
  if (!dbPool) {
    throw createAppError(503, 'DATABASE_NOT_CONFIGURED', 'Database client is not configured.');
  }

  try {
    return await runQuery(dbPool);
  } catch (err) {
    if (err?.statusCode && err?.code) {
      throw err;
    }
    if (err?.code === '23505') {
      throw createAppError(
        409,
        'DUPLICATE_RECORD',
        options.conflictMessage || 'A record with the same unique key already exists.',
      );
    }
    throw createAppError(503, 'DATABASE_UNREACHABLE', failureMessage);
  }
}
