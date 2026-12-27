import { createApp } from './app.js';
import { closeDbPool, createDbPool } from './config/db.js';
import { loadDotenvFile, loadEnv } from './config/env.js';

loadDotenvFile();

const config = loadEnv(process.env, { requireDatabase: false });
const dbPool = config.databaseConfigured ? createDbPool(config) : null;

const app = createApp(config, { dbPool });

const server = app.listen(config.port, () => {
  console.info(
    `[trafficpulse-backend] Listening on http://localhost:${config.port} (env=${config.nodeEnv})`,
  );
  if (!config.databaseConfigured) {
    console.warn(
      '[trafficpulse-backend] DATABASE_URL not configured locally; /api/v1/health/database will report DATABASE_NOT_CONFIGURED.',
    );
  }
});

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`[trafficpulse-backend] Received ${signal}, shutting down HTTP server...`);

  await new Promise((resolve) => server.close(resolve));
  await closeDbPool(dbPool);
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
