import { executeDbQuery } from '../utils/errors.js';

const EXPECTED_CATEGORY_CODES = [
  'car',
  'two_wheeler',
  'three_wheeler',
  'bus',
  'lcv',
  'truck',
  'bicycle',
];

/**
 * Executes a read-only connectivity and reference-data check against
 * public.vehicle_categories via the server-side PostgreSQL pool.
 *
 * @param {import('pg').Pool | null} dbPool
 */
export async function checkDatabaseHealth(dbPool) {
  const result = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        `SELECT code, name, pcu_factor::float8 AS pcu_factor, display_order
         FROM public.vehicle_categories
         ORDER BY display_order ASC`,
      ),
    'Database connectivity check failed.',
  );

  const categories = Array.isArray(result?.rows) ? result.rows : [];
  const returnedCodes = categories.map((row) => row.code);
  const expectedCategoriesVerified =
    categories.length === EXPECTED_CATEGORY_CODES.length &&
    EXPECTED_CATEGORY_CODES.every((code) => returnedCodes.includes(code));

  return {
    connected: true,
    status: 'connected',
    verifiedTable: 'vehicle_categories',
    vehicleCategoryCount: categories.length,
    expectedCategoriesVerified,
    vehicleCategories: categories,
  };
}
