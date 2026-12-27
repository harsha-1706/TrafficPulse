import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createDbPool } from './config/db.js';
import { createErrorHandler } from './middleware/error.middleware.js';
import { notFoundHandler } from './middleware/not-found.middleware.js';
import { createAiRouter } from './routes/ai.routes.js';
import { createAnalyticsRouter } from './routes/analytics.routes.js';
import { createForecastRouter } from './routes/forecast.routes.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createJunctionRouter } from './routes/junction.routes.js';
import { createSimulationRouter } from './routes/simulation.routes.js';
import { createVehicleCategoryRouter } from './routes/vehicle-category.routes.js';

/**
 * Builds and configures the Express application instance without binding a port.
 *
 * @param {{ nodeEnv: string, corsOrigins: string[], databaseConfigured?: boolean, databaseUrl?: string | null, isServerless?: boolean }} config
 * @param {{ dbPool?: import('pg').Pool | null }} [dependencies]
 */
export function createApp(config, dependencies = {}) {
  const app = express();
  const dbPool =
    'dbPool' in dependencies
      ? dependencies.dbPool
      : config.databaseConfigured
        ? createDbPool(config)
        : null;

  app.disable('x-powered-by');

  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  if (config.nodeEnv !== 'test') {
    app.use((req, res, next) => {
      const startedAt = Date.now();
      res.on('finish', () => {
        const durationMs = Date.now() - startedAt;
        console.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`);
      });
      next();
    });
  }

  app.use('/api/v1/health', createHealthRouter(config, { dbPool }));
  app.use('/api/v1/vehicle-categories', createVehicleCategoryRouter({ dbPool }));
  app.use('/api/v1/junctions', createJunctionRouter({ dbPool }));
  app.use('/api/v1/simulation', createSimulationRouter({ dbPool }));
  app.use('/api/v1/analytics', createAnalyticsRouter({ dbPool }));
  app.use('/api/v1/forecasts', createForecastRouter({ dbPool }));
  app.use('/api/v1/ai', createAiRouter({ dbPool }));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ nodeEnv: config.nodeEnv }));

  return app;
}
