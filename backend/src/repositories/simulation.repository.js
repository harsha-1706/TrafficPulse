import { executeDbQuery } from '../utils/errors.js';

const SCENARIO_SELECT = `
  id,
  code,
  name,
  description,
  scenario_type,
  interval_minutes,
  window_start,
  window_end,
  parameters,
  is_default,
  is_active
`;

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
 * Idempotently upserts the demo junction network keyed by unique junction code.
 *
 * @param {import('pg').Pool | null} dbPool
 * @param {Array<Record<string, unknown>>} demoJunctions
 */
export async function upsertDemoJunctions(dbPool, demoJunctions) {
  const dbRows = demoJunctions.map(({ demandProfile: _profile, ...columns }) => columns);
  const result = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        `WITH upserted AS (
           INSERT INTO public.junctions (
             code,
             name,
             corridor,
             city,
             latitude,
             longitude,
             junction_type,
             lane_count,
             hourly_capacity_pcu,
             is_active
           )
           SELECT
             r.code,
             r.name,
             r.corridor,
             r.city,
             r.latitude,
             r.longitude,
             r.junction_type,
             r.lane_count,
             r.hourly_capacity_pcu,
             r.is_active
           FROM jsonb_to_recordset($1::jsonb) AS r(
             code                VARCHAR(32),
             name                VARCHAR(120),
             corridor            VARCHAR(120),
             city                VARCHAR(80),
             latitude            NUMERIC(9,6),
             longitude           NUMERIC(9,6),
             junction_type       VARCHAR(32),
             lane_count          SMALLINT,
             hourly_capacity_pcu INTEGER,
             is_active           BOOLEAN
           )
           ON CONFLICT (code) DO UPDATE
           SET
             name                = EXCLUDED.name,
             corridor            = EXCLUDED.corridor,
             city                = EXCLUDED.city,
             latitude            = EXCLUDED.latitude,
             longitude           = EXCLUDED.longitude,
             junction_type       = EXCLUDED.junction_type,
             lane_count          = EXCLUDED.lane_count,
             hourly_capacity_pcu = EXCLUDED.hourly_capacity_pcu,
             is_active           = EXCLUDED.is_active,
             updated_at          = now()
           RETURNING ${JUNCTION_SELECT}
         )
         SELECT * FROM upserted ORDER BY name ASC`,
        [JSON.stringify(dbRows)],
      ),
    'Failed to initialize demo junctions.',
  );

  return Array.isArray(result?.rows) ? result.rows : [];
}

/**
 * Lists all active simulation scenarios ordered with default scenario first.
 *
 * @param {import('pg').Pool | null} dbPool
 */
export async function findActiveScenarios(dbPool) {
  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${SCENARIO_SELECT}
       FROM public.simulation_scenarios
       WHERE is_active = true
       ORDER BY is_default DESC, created_at ASC`,
    ),
  );

  return Array.isArray(result?.rows) ? result.rows : [];
}

/**
 * Finds an active simulation scenario by UUID.
 */
export async function findScenarioById(dbPool, scenarioId) {
  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${SCENARIO_SELECT}
       FROM public.simulation_scenarios
       WHERE id = $1::uuid
         AND is_active = true
       LIMIT 1`,
      [scenarioId],
    ),
  );

  return result?.rows?.[0] ?? null;
}

/**
 * Finds an active simulation scenario by code.
 */
export async function findScenarioByCode(dbPool, scenarioCode) {
  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${SCENARIO_SELECT}
       FROM public.simulation_scenarios
       WHERE code = $1
         AND is_active = true
       LIMIT 1`,
      [scenarioCode],
    ),
  );

  return result?.rows?.[0] ?? null;
}

/**
 * Finds the active default simulation scenario.
 */
export async function findDefaultScenario(dbPool) {
  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${SCENARIO_SELECT}
       FROM public.simulation_scenarios
       WHERE is_default = true
         AND is_active = true
       LIMIT 1`,
    ),
  );

  return result?.rows?.[0] ?? null;
}

/**
 * Idempotently ensures the default simulation scenario exists without violating
 * the single-default partial unique index.
 */
export async function ensureDefaultScenario(dbPool, scenarioRecord) {
  const existingByCode = await findScenarioByCode(dbPool, scenarioRecord.code);
  if (existingByCode) {
    return existingByCode;
  }

  const existingDefault = await findDefaultScenario(dbPool);
  const isDefaultFlag = existingDefault ? false : Boolean(scenarioRecord.is_default);

  const result = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        `INSERT INTO public.simulation_scenarios (
           code,
           name,
           description,
           scenario_type,
           interval_minutes,
           window_start,
           window_end,
           parameters,
           is_default,
           is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6::timestamptz, $7::timestamptz, $8::jsonb, $9, $10)
         ON CONFLICT (code) DO UPDATE
         SET
           name             = EXCLUDED.name,
           description      = EXCLUDED.description,
           scenario_type    = EXCLUDED.scenario_type,
           interval_minutes = EXCLUDED.interval_minutes,
           window_start     = EXCLUDED.window_start,
           window_end       = EXCLUDED.window_end,
           parameters       = EXCLUDED.parameters,
           is_active        = EXCLUDED.is_active
         RETURNING ${SCENARIO_SELECT}`,
        [
          scenarioRecord.code,
          scenarioRecord.name,
          scenarioRecord.description,
          scenarioRecord.scenario_type,
          scenarioRecord.interval_minutes,
          scenarioRecord.window_start,
          scenarioRecord.window_end,
          JSON.stringify(scenarioRecord.parameters || {}),
          isDefaultFlag,
          Boolean(scenarioRecord.is_active),
        ],
      ),
    'Failed to initialize simulation scenario.',
  );

  return result?.rows?.[0] ?? null;
}

/**
 * Finds active junctions matching the provided UUID list.
 */
export async function findActiveJunctionsByIds(dbPool, junctionIds) {
  if (!Array.isArray(junctionIds) || junctionIds.length === 0) return [];

  const result = await executeDbQuery(dbPool, (pool) =>
    pool.query(
      `SELECT ${JUNCTION_SELECT}
       FROM public.junctions
       WHERE id = ANY($1::uuid[])
         AND is_active = true
       ORDER BY name ASC`,
      [junctionIds],
    ),
  );

  return Array.isArray(result?.rows) ? result.rows : [];
}

/**
 * Atomically inserts a batch of simulated observations, category counts, and
 * turning movements inside a single PostgreSQL transaction via stored function.
 */
export async function insertSimulatedObservationsBatch(dbPool, observations) {
  const result = await executeDbQuery(
    dbPool,
    (pool) =>
      pool.query(
        'SELECT public.insert_simulated_observations_batch($1::jsonb) AS result',
        [JSON.stringify(observations)],
      ),
    'Failed to persist simulated observations.',
    {
      conflictMessage:
        'One or more generated observation intervals already exist for the selected scenario and junctions.',
    },
  );

  return result?.rows?.[0]?.result ?? null;
}
