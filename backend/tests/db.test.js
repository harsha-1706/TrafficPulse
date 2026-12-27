import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { closeDbPool, createDbPool } from '../src/config/db.js';
import { checkDatabaseHealth } from '../src/services/database-health.service.js';

function createMockDbPool(handler) {
  return {
    async query(sql, params) {
      return handler({ sql, params });
    },
  };
}

describe('PostgreSQL pool initialization', () => {
  it('throws a clear error when DATABASE_URL is missing', () => {
    assert.throws(() => createDbPool({}), /requires DATABASE_URL/);
    assert.throws(() => createDbPool({ databaseUrl: '   ' }), /requires DATABASE_URL/);
  });

  it('initializes a server-side PostgreSQL pool without opening eager sockets', async () => {
    const pool = createDbPool({
      databaseUrl:
        'postgresql://neondb_owner:dummy@ep-demo-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require',
      nodeEnv: 'test',
    });

    assert.equal(typeof pool.query, 'function');
    await closeDbPool(pool);
  });
});

describe('Database connectivity service', () => {
  it('returns 503 DATABASE_NOT_CONFIGURED when pool is null', async () => {
    await assert.rejects(
      () => checkDatabaseHealth(null),
      (err) => err.statusCode === 503 && err.code === 'DATABASE_NOT_CONFIGURED',
    );
  });

  it('queries vehicle_categories read-only and confirms all seven expected categories', async () => {
    const sevenRows = [
      { code: 'car', name: 'Cars', pcu_factor: 1, display_order: 1 },
      { code: 'two_wheeler', name: 'Two-wheelers', pcu_factor: 0.5, display_order: 2 },
      { code: 'three_wheeler', name: 'Three-wheelers', pcu_factor: 0.8, display_order: 3 },
      { code: 'bus', name: 'Buses', pcu_factor: 3, display_order: 4 },
      { code: 'lcv', name: 'Light Commercial Vehicles (LCVs)', pcu_factor: 1.5, display_order: 5 },
      { code: 'truck', name: 'Trucks', pcu_factor: 3, display_order: 6 },
      { code: 'bicycle', name: 'Bicycles', pcu_factor: 0.25, display_order: 7 },
    ];

    let capturedQuery = null;
    const mockPool = createMockDbPool(async (q) => {
      capturedQuery = q;
      return { rows: sevenRows };
    });

    const result = await checkDatabaseHealth(mockPool);

    assert.match(capturedQuery.sql, /FROM public\.vehicle_categories/i);
    assert.match(capturedQuery.sql, /ORDER BY display_order ASC/i);
    assert.equal(result.connected, true);
    assert.equal(result.status, 'connected');
    assert.equal(result.verifiedTable, 'vehicle_categories');
    assert.equal(result.vehicleCategoryCount, 7);
    assert.equal(result.expectedCategoriesVerified, true);
  });

  it('sanitizes PostgreSQL error details without leaking connection strings', async () => {
    const mockPool = createMockDbPool(async () => {
      const err = new Error('postgres://secret-host:5432 connection refused');
      err.code = 'ECONNREFUSED';
      throw err;
    });

    await assert.rejects(
      () => checkDatabaseHealth(mockPool),
      (err) =>
        err.statusCode === 503 &&
        err.code === 'DATABASE_UNREACHABLE' &&
        err.message === 'Database connectivity check failed.',
    );
  });
});
