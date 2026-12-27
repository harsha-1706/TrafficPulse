import { executeDbQuery } from '../utils/errors.js';

const AI_FORECAST_SELECT_FIELDS = `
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
 * Retrieves prior simulated observations (including vehicle category counts and
 * turning movements) strictly completed at or before beforeTimestamp.
 */
export async function findHistoricalObservationsForAi(
  dbPool,
  { junctionId, scenarioId, beforeTimestamp = null, limit = 192 },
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
         ) AS observation_vehicle_counts,
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'movement_type', tm.movement_type,
                 'vehicle_count', tm.vehicle_count
               )
             )
             FROM public.turning_movements tm
             WHERE tm.observation_id = o.id
           ),
           '[]'::json
         ) AS turning_movements
       FROM public.traffic_observations o
       WHERE o.junction_id = $1::uuid
         AND o.scenario_id = $2::uuid
         AND o.is_simulated = true
         AND ($3::timestamptz IS NULL OR o.interval_end <= $3::timestamptz)
       ORDER BY o.interval_start DESC
       LIMIT $4::integer`,
      [junctionId, scenarioId, beforeTimestamp ?? null, limit],
    ),
  );

  return Array.isArray(res?.rows) ? res.rows : [];
}

/**
 * Queries stored ML predictions from public.traffic_forecasts filtered by model_name.
 */
export async function findStoredMlPredictions(
  dbPool,
  { modelName = 'traffic_ml_model_v1', junctionId, scenarioId, start, end, horizonMinutes, limit = 200 },
) {
  const res = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${AI_FORECAST_SELECT_FIELDS}
       FROM public.traffic_forecasts tf
       JOIN public.junctions j ON j.id = tf.junction_id
       LEFT JOIN public.vehicle_categories vc ON vc.id = tf.vehicle_category_id
       WHERE tf.vehicle_category_id IS NULL
         AND tf.is_predicted = true
         AND tf.model_name = $1::varchar
         AND ($2::uuid IS NULL OR tf.junction_id = $2::uuid)
         AND ($3::uuid IS NULL OR tf.scenario_id = $3::uuid)
         AND ($4::timestamptz IS NULL OR tf.target_interval_start >= $4::timestamptz)
         AND ($5::timestamptz IS NULL OR tf.target_interval_end <= $5::timestamptz)
         AND ($6::smallint IS NULL OR tf.horizon_minutes = $6::smallint)
       ORDER BY tf.target_interval_start ASC, tf.forecast_generated_at DESC
       LIMIT $7::integer`,
      [
        modelName,
        junctionId ?? null,
        scenarioId ?? null,
        start ?? null,
        end ?? null,
        horizonMinutes ?? null,
        limit,
      ],
    ),
  );

  return Array.isArray(res?.rows) ? res.rows : [];
}

/**
 * Queries stored ML category-level rows matching the target interval window.
 */
export async function findStoredMlCategoryPredictions(
  dbPool,
  { modelName = 'traffic_ml_model_v1', junctionIds, scenarioId, start, end },
) {
  if (!Array.isArray(junctionIds) || junctionIds.length === 0) return [];

  const res = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${AI_FORECAST_SELECT_FIELDS}
       FROM public.traffic_forecasts tf
       JOIN public.junctions j ON j.id = tf.junction_id
       LEFT JOIN public.vehicle_categories vc ON vc.id = tf.vehicle_category_id
       WHERE tf.vehicle_category_id IS NOT NULL
         AND tf.junction_id = ANY($1::uuid[])
         AND tf.is_predicted = true
         AND tf.model_name = $2::varchar
         AND ($3::uuid IS NULL OR tf.scenario_id = $3::uuid)
         AND ($4::timestamptz IS NULL OR tf.target_interval_start >= $4::timestamptz)
         AND ($5::timestamptz IS NULL OR tf.target_interval_end <= $5::timestamptz)
       ORDER BY tf.target_interval_start ASC
       LIMIT 1000`,
      [junctionIds, modelName, scenarioId ?? null, start ?? null, end ?? null],
    ),
  );

  return Array.isArray(res?.rows) ? res.rows : [];
}
