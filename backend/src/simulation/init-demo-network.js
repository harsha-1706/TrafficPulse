import { closeDbPool, createDbPool } from './../config/db.js';
import { loadDotenvFile, loadEnv } from './../config/env.js';
import { initializeDemoNetworkAndScenario } from './../services/simulation.service.js';

async function main() {
  loadDotenvFile();
  const config = loadEnv(process.env, { requireDatabase: true });
  const dbPool = createDbPool(config);

  try {
    const summary = await initializeDemoNetworkAndScenario(dbPool);
    console.info(
      `[trafficpulse-demo-init] Initialized ${summary.junctionCount} demo junctions and scenario "${summary.scenario.code}" (${summary.scenario.id}).`,
    );
  } finally {
    await closeDbPool(dbPool);
  }
}

main().catch((err) => {
  console.error(`[trafficpulse-demo-init] Failed: ${err.message}`);
  process.exit(1);
});
