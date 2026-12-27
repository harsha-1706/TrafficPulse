import { getJunctionById, listJunctions } from '../services/junction.service.js';

/**
 * Creates controller handlers for /api/v1/junctions.
 *
 * @param {{ dbPool?: import('pg').Pool | null }} [dependencies]
 */
export function createJunctionController(dependencies = {}) {
  const { dbPool = null } = dependencies;

  async function getJunctions(_req, res, next) {
    try {
      const junctions = await listJunctions(dbPool);
      res.status(200).json({
        success: true,
        data: junctions,
        meta: {
          count: junctions.length,
          apiVersion: 'v1',
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async function getJunction(req, res, next) {
    try {
      const junction = await getJunctionById(dbPool, req.params.id);
      res.status(200).json({
        success: true,
        data: junction,
        meta: {
          apiVersion: 'v1',
        },
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    getJunctions,
    getJunction,
  };
}
