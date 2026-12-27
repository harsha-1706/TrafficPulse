import {
  compareForecastsWithObservations,
  generateShortTermForecasts,
  getForecastById,
  listForecasts,
  listJunctionForecasts,
} from '../services/forecast.service.js';

function buildMeta(extra = {}) {
  return {
    apiVersion: 'v1',
    isPredicted: true,
    isSimulatedBasis: true,
    note: 'Statistical baseline forecasts derived from synthetic demo traffic observations; not a validated real-world prediction system.',
    ...extra,
  };
}

/**
 * Creates controller handlers for /api/v1/forecasts endpoints.
 *
 * @param {{ dbPool?: import('pg').Pool | null }} [dependencies]
 */
export function createForecastController(dependencies = {}) {
  const { dbPool = null } = dependencies;

  async function postGenerate(req, res, next) {
    try {
      const data = await generateShortTermForecasts(dbPool, req.body);
      res.status(201).json({
        success: true,
        data,
        meta: buildMeta({
          insertedForecasts: data.insertedForecasts,
        }),
      });
    } catch (err) {
      next(err);
    }
  }

  async function getForecasts(req, res, next) {
    try {
      const data = await listForecasts(dbPool, req.query);
      res.status(200).json({
        success: true,
        data,
        meta: buildMeta({ count: data.length }),
      });
    } catch (err) {
      next(err);
    }
  }

  async function getForecast(req, res, next) {
    try {
      const data = await getForecastById(dbPool, req.params.id);
      res.status(200).json({
        success: true,
        data,
        meta: buildMeta(),
      });
    } catch (err) {
      next(err);
    }
  }

  async function getJunctionForecasts(req, res, next) {
    try {
      const data = await listJunctionForecasts(dbPool, req.params.id, req.query);
      res.status(200).json({
        success: true,
        data,
        meta: buildMeta({ count: data.forecasts.length }),
      });
    } catch (err) {
      next(err);
    }
  }

  async function getComparison(req, res, next) {
    try {
      const data = await compareForecastsWithObservations(dbPool, req.query);
      res.status(200).json({
        success: true,
        data,
        meta: buildMeta({
          matchedCount: data.evaluation.matchedCount,
          evaluationStatus: data.evaluation.status,
        }),
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    postGenerate,
    getForecasts,
    getForecast,
    getJunctionForecasts,
    getComparison,
  };
}
