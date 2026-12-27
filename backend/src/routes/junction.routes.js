import { Router } from 'express';
import { createJunctionController } from '../controllers/junction.controller.js';

/**
 * Builds the /api/v1/junctions router.
 *
 * @param {{ dbPool?: import('pg').Pool | null }} [dependencies]
 */
export function createJunctionRouter(dependencies = {}) {
  const router = Router();
  const { getJunctions, getJunction } = createJunctionController(dependencies);

  router.get('/', getJunctions);
  router.get('/:id', getJunction);

  return router;
}
