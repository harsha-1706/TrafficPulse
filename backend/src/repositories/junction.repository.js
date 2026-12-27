import { executeDbQuery } from '../utils/errors.js';

const JUNCTION_SELECT = `
  id,
  code,
  name,
  corridor,
  city,
  latitude::float8 AS latitude,
  longitude::float8 AS longitude,
  junction_type,
  lane_count,
  hourly_capacity_pcu,
  is_active
`;

/**
 * Retrieves all active junctions ordered by name ascending.
 *
 * @param {import('pg').Pool | null} dbPool
 */
export async function findActiveJunctions(dbPool) {
  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${JUNCTION_SELECT}
       FROM public.junctions
       WHERE is_active = true
       ORDER BY name ASC`,
    ),
  );

  return Array.isArray(result?.rows) ? result.rows : [];
}

/**
 * Retrieves a single active junction by UUID, or null when none matches.
 *
 * @param {import('pg').Pool | null} dbPool
 * @param {string} junctionId
 */
export async function findActiveJunctionById(dbPool, junctionId) {
  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${JUNCTION_SELECT}
       FROM public.junctions
       WHERE id = $1::uuid
         AND is_active = true
       LIMIT 1`,
      [junctionId],
    ),
  );

  return result?.rows?.[0] ?? null;
}
