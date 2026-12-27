import { listVehicleCategories } from '../services/vehicle-category.service.js';

/**
 * Creates controller handlers for /api/v1/vehicle-categories.
 *
 * @param {{ dbPool?: import('pg').Pool | null }} [dependencies]
 */
export function createVehicleCategoryController(dependencies = {}) {
  const { dbPool = null } = dependencies;

  async function getVehicleCategories(_req, res, next) {
    try {
      const categories = await listVehicleCategories(dbPool);
      res.status(200).json({
        success: true,
        data: categories,
        meta: {
          count: categories.length,
          apiVersion: 'v1',
        },
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    getVehicleCategories,
  };
}
