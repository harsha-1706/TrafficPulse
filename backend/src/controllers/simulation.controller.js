import {
  generateSimulatedTraffic,
  listSimulationScenarios,
} from '../services/simulation.service.js';

/**
 * Creates controller handlers for /api/v1/simulation endpoints.
 *
 * @param {{ dbPool?: import('pg').Pool | null }} [dependencies]
 */
export function createSimulationController(dependencies = {}) {
  const { dbPool = null } = dependencies;

  async function getScenarios(_req, res, next) {
    try {
      const scenarios = await listSimulationScenarios(dbPool);
      res.status(200).json({
        success: true,
        data: scenarios,
        meta: {
          count: scenarios.length,
          apiVersion: 'v1',
          isSimulated: true,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async function postGenerate(req, res, next) {
    try {
      const summary = await generateSimulatedTraffic(dbPool, req.body);
      res.status(201).json({
        success: true,
        data: summary,
        meta: {
          apiVersion: 'v1',
          isSimulated: true,
          note: 'Generated traffic records are synthetic demo observations and not real Bengaluru traffic measurements.',
        },
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    getScenarios,
    postGenerate,
  };
}
