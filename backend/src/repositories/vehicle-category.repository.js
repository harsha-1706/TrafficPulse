import { executeDbQuery } from '../utils/errors.js';

/**
 * Retrieves all vehicle categories ordered by display_order ascending.
 *
 * @param {import('pg').Pool | null} dbPool
 */
export async function findAllVehicleCategories(dbPool) {
  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT
         id,
         code,
         name,
         pcu_factor::float8 AS pcu_factor,
         display_order,
         description
       FROM public.vehicle_categories
       ORDER BY display_order ASC`,
    ),
  );

  return Array.isArray(result?.rows) ? result.rows : [];
}
