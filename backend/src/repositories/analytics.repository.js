import { executeDbQuery } from '../utils/errors.js';

/**
 * Calls read-only PostgreSQL function for overall dataset analytics.
 */
export async function fetchOverviewAnalytics(dbPool, { start, end, scenarioId }) {
  const res = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.get_analytics_overview($1::timestamptz, $2::timestamptz, $3::uuid) AS result',
        [start, end, scenarioId],
      ),
    'Failed to aggregate overview analytics.',
  );
  return res?.rows?.[0]?.result ?? null;
}

/**
 * Calls read-only PostgreSQL function for single-junction analytics.
 */
export async function fetchJunctionAnalytics(
  dbPool,
  { junctionId, start, end, scenarioId },
) {
  const res = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.get_analytics_junction_detail($1::uuid, $2::timestamptz, $3::timestamptz, $4::uuid) AS result',
        [junctionId, start, end, scenarioId],
      ),
    'Failed to aggregate junction analytics.',
  );
  return res?.rows?.[0]?.result ?? null;
}

/**
 * Calls read-only PostgreSQL function for time-bucketed traffic trends.
 */
export async function fetchTrafficTrends(
  dbPool,
  { start, end, junctionId, scenarioId, intervalMinutes, limit },
) {
  const res = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.get_analytics_traffic_trends($1::timestamptz, $2::timestamptz, $3::uuid, $4::uuid, $5::integer, $6::integer) AS result',
        [start, end, junctionId, scenarioId, intervalMinutes, limit],
      ),
    'Failed to aggregate traffic trends.',
  );
  return res?.rows?.[0]?.result ?? null;
}

/**
 * Calls read-only PostgreSQL function for vehicle category distribution.
 */
export async function fetchVehicleDistribution(
  dbPool,
  { start, end, junctionId, scenarioId },
) {
  const res = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.get_analytics_vehicle_distribution($1::timestamptz, $2::timestamptz, $3::uuid, $4::uuid) AS result',
        [start, end, junctionId, scenarioId],
      ),
    'Failed to aggregate vehicle distribution.',
  );
  return res?.rows?.[0]?.result ?? null;
}

/**
 * Calls read-only PostgreSQL function for congestion summary and time-series.
 */
export async function fetchCongestionAnalytics(
  dbPool,
  { start, end, junctionId, scenarioId, intervalMinutes },
) {
  const res = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.get_analytics_congestion($1::timestamptz, $2::timestamptz, $3::uuid, $4::uuid, $5::integer) AS result',
        [start, end, junctionId, scenarioId, intervalMinutes],
      ),
    'Failed to aggregate congestion analytics.',
  );
  return res?.rows?.[0]?.result ?? null;
}

/**
 * Calls read-only PostgreSQL function for turning movement totals and junction breakdown.
 */
export async function fetchTurningMovementsAnalytics(
  dbPool,
  { start, end, junctionId, scenarioId },
) {
  const res = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.get_analytics_turning_movements($1::timestamptz, $2::timestamptz, $3::uuid, $4::uuid) AS result',
        [start, end, junctionId, scenarioId],
      ),
    'Failed to aggregate turning movement analytics.',
  );
  return res?.rows?.[0]?.result ?? null;
}
