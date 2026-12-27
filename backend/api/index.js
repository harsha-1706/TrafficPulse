import { createApp } from '../src/app.js';
import { createDbPool } from '../src/config/db.js';
import { loadEnv } from '../src/config/env.js';

const config = loadEnv(process.env, { requireDatabase: false });
const dbPool = config.databaseConfigured ? createDbPool(config) : null;

const app = createApp(config, { dbPool });

export default app;
