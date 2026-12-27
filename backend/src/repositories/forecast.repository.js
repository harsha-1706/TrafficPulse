import { executeDbQuery } from '../utils/errors.js';

const FORECAST_SELECT_FIELDS = `
  tf.id,
  tf.junction_id,
  tf.scenario_id,
  tf.vehicle_category_id,
  tf.target_interval_start,
  tf.target_interval_end,
  tf.horizon_minutes,
  tf.predicted_vehicle_count,
  tf.predicted_pcu::float8 AS predicted_pcu,
  tf.predicted_congestion_index::float8 AS predicted_congestion_index,
  tf.predicted_congestion_level,
  tf.confidence_lower,
  tf.confidence_upper,
  tf.confidence_score::float8 AS confidence_score,
  tf.model_name,
  tf.model_version,
  tf.forecast_generated_at,
  tf.is_predicted,
  tf.is_simulated_basis,
  json_build_object(
    'id', j.id,
    'code', j.code,
    'name', j.name,
    'corridor', j.corridor,
    'junction_type', j.junction_type
  ) AS junctions,
  CASE
    WHEN vc.id IS NOT NULL THEN json_build_object(
      'id', vc.id,
      'code', vc.code,
      'name', vc.name,
      'display_order', vc.display_order
    )
    ELSE NULL
  END AS vehicle_categories
`;

/**
 * Retrieves recent historical simulated observations strictly prior to beforeTimestamp
 * for a specific junction, including per-category breakdowns.
 */
export async function findHistoricalObservationsForJunction(
  dbPool,
  { junctionId, scenarioId, beforeTimestamp, limit = 192 },
) {
  const res = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT
         o.id,
         o.junction_id,
         o.scenario_id,
         o.interval_start,
         o.interval_end,
         o.interval_minutes,
         o.total_vehicles,
         o.total_pcu::float8 AS total_pcu,
         o.congestion_index::float8 AS congestion_index,
         o.congestion_level,
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'vehicle_category_id', ovc.vehicle_category_id,
                 'vehicle_count', ovc.vehicle_count,
                 'pcu_equivalent', ovc.pcu_equivalent::float8
               )
             )
             FROM public.observation_vehicle_counts ovc
             WHERE ovc.observation_id = o.id
           ),
           '[]'::json
         ) AS observation_vehicle_counts
       FROM public.traffic_observations o
       WHERE o.junction_id = $1::uuid
         AND o.scenario_id = $2::uuid
         AND o.is_simulated = true
         AND o.interval_end <= $3::timestamptz
       ORDER BY o.interval_start DESC
       LIMIT $4::integer`,
      [junctionId, scenarioId, beforeTimestamp, limit],
    ),
  );

  return Array.isArray(res?.rows) ? res.rows : [];
}

/**
 * Atomically inserts a batch of aggregate and category-level forecasts via stored function.
 */
export async function insertForecastsBatch(dbPool, forecastRows) {
  const res = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.insert_forecasts_batch($1::jsonb) AS result',
        [JSON.stringify(forecastRows)],
      ),
    'Failed to persist forecast records.',
    {
      conflictMessage:
        'Forecast records for this model, generation timestamp, and target interval window already exist.',
    },
  );

  return res?.rows?.[0]?.result ?? null;
}

/**
 * Queries aggregate forecast records (vehicle_category_id IS NULL) with optional filters.
 */
export async function findAggregateForecasts(
  dbPool,
  { junctionId, scenarioId, start, end, horizonMinutes, modelName = null, limit = 200 },
) {
  const res = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${FORECAST_SELECT_FIELDS}
       FROM public.traffic_forecasts tf
       JOIN public.junctions j ON j.id = tf.junction_id
       LEFT JOIN public.vehicle_categories vc ON vc.id = tf.vehicle_category_id
       WHERE tf.vehicle_category_id IS NULL
         AND tf.is_predicted = true
         AND ($1::uuid IS NULL OR tf.junction_id = $1::uuid)
         AND ($2::uuid IS NULL OR tf.scenario_id = $2::uuid)
         AND ($3::timestamptz IS NULL OR tf.target_interval_start >= $3::timestamptz)
         AND ($4::timestamptz IS NULL OR tf.target_interval_end <= $4::timestamptz)
         AND ($5::smallint IS NULL OR tf.horizon_minutes = $5::smallint)
         AND ($6::varchar IS NULL OR tf.model_name = $6::varchar)
       ORDER BY tf.target_interval_start ASC, tf.forecast_generated_at DESC
       LIMIT $7::integer`,
      [
        junctionId ?? null,
        scenarioId ?? null,
        start ?? null,
        end ?? null,
        horizonMinutes ?? null,
        modelName ?? null,
        limit,
      ],
    ),
  );

  return Array.isArray(res?.rows) ? res.rows : [];
}

/**
 * Queries category-level forecast rows matching a set of forecast interval keys.
 */
export async function findCategoryForecastsForWindows(
  dbPool,
  { junctionIds, scenarioId, start, end },
) {
  if (!Array.isArray(junctionIds) || junctionIds.length === 0) return [];

  const res = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${FORECAST_SELECT_FIELDS}
       FROM public.traffic_forecasts tf
       JOIN public.junctions j ON j.id = tf.junction_id
       LEFT JOIN public.vehicle_categories vc ON vc.id = tf.vehicle_category_id
       WHERE tf.vehicle_category_id IS NOT NULL
         AND tf.junction_id = ANY($1::uuid[])
         AND tf.is_predicted = true
         AND ($2::uuid IS NULL OR tf.scenario_id = $2::uuid)
         AND ($3::timestamptz IS NULL OR tf.target_interval_start >= $3::timestamptz)
         AND ($4::timestamptz IS NULL OR tf.target_interval_end <= $4::timestamptz)
       ORDER BY tf.target_interval_start ASC
       LIMIT 1000`,
      [junctionIds, scenarioId ?? null, start ?? null, end ?? null],
    ),
  );

  return Array.isArray(res?.rows) ? res.rows : [];
}

/**
 * Finds a single forecast record by UUID.
 */
export async function findForecastById(dbPool, forecastId) {
  const res = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${FORECAST_SELECT_FIELDS}
       FROM public.traffic_forecasts tf
       JOIN public.junctions j ON j.id = tf.junction_id
       LEFT JOIN public.vehicle_categories vc ON vc.id = tf.vehicle_category_id
       WHERE tf.id = $1::uuid
       LIMIT 1`,
      [forecastId],
    ),
  );

  return res?.rows?.[0] ?? null;
}

/**
 * Fetches actual simulated observations for forecast-vs-actual comparison.
 */
export async function findActualObservationsForComparison(
  dbPool,
  { junctionIds, scenarioId, start, end },
) {
  if (!Array.isArray(junctionIds) || junctionIds.length === 0) return [];

  const res = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT
         id,
         junction_id,
         scenario_id,
         interval_start,
         interval_end,
         total_vehicles,
         total_pcu::float8 AS total_pcu,
         congestion_index::float8 AS congestion_index,
         congestion_level
       FROM public.traffic_observations
       WHERE junction_id = ANY($1::uuid[])
         AND is_simulated = true
         AND ($2::uuid IS NULL OR scenario_id = $2::uuid)
         AND ($3::timestamptz IS NULL OR interval_start >= $3::timestamptz)
         AND ($4::timestamptz IS NULL OR interval_end <= $4::timestamptz)
       ORDER BY interval_start ASC
       LIMIT 1000`,
      [junctionIds, scenarioId ?? null, start ?? null, end ?? null],
    ),
  );

  return Array.isArray(res?.rows) ? res.rows : [];
}
