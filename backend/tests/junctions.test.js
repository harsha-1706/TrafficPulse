import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';

let activeServer = null;

async function startServerWithMock(mockDbPool) {
  const config = loadEnv({ NODE_ENV: 'test' });
  const app = createApp(config, { dbPool: mockDbPool });

  await new Promise((resolve) => {
    activeServer = app.listen(0, '127.0.0.1', resolve);
  });

  const address = activeServer.address();
  return `http://127.0.0.1:${address.port}`;
}

function createJunctionMockPool({
  listData = [],
  singleData = null,
  throwErr = null,
  spy = null,
} = {}) {
  return {
    async query(sql, params = []) {
      const isSingle = /WHERE id = \$1::uuid/i.test(sql);
      if (spy) {
        spy({ mode: isSingle ? 'single' : 'list', sql, params });
      }
      if (throwErr) throw throwErr;
      if (isSingle) {
        return { rows: singleData ? [singleData] : [] };
      }
      return { rows: listData };
    },
  };
}

afterEach(async () => {
  if (activeServer) {
    await new Promise((resolve) => activeServer.close(resolve));
    activeServer = null;
  }
});

describe('GET /api/v1/junctions', () => {
  it('retrieves active junctions with explicit columns and formatted response', async () => {
    let querySpy = null;
    const sampleJunction = {
      id: '11111111-1111-4111-8111-111111111111',
      code: 'BLR-SLK-01',
      name: 'Silk Board Junction',
      corridor: 'Outer Ring Road',
      city: 'Bengaluru',
      latitude: 12.91765,
      longitude: 77.62382,
      junction_type: 'flyover_interchange',
      lane_count: 8,
      hourly_capacity_pcu: 4200,
      is_active: true,
    };

    const baseUrl = await startServerWithMock(
      createJunctionMockPool({
        listData: [sampleJunction],
        spy: (q) => {
          querySpy = q;
        },
      }),
    );

    const response = await fetch(`${baseUrl}/api/v1/junctions`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.match(querySpy.sql, /FROM public\.junctions/i);
    assert.equal(/SELECT\s+\*/i.test(querySpy.sql), false);
    assert.match(querySpy.sql, /WHERE is_active = true/i);
    assert.match(querySpy.sql, /ORDER BY name ASC/i);

    assert.equal(body.success, true);
    assert.equal(body.meta.count, 1);
    assert.equal(body.meta.apiVersion, 'v1');
    assert.deepEqual(body.data[0], {
      id: '11111111-1111-4111-8111-111111111111',
      code: 'BLR-SLK-01',
      name: 'Silk Board Junction',
      corridor: 'Outer Ring Road',
      city: 'Bengaluru',
      latitude: 12.91765,
      longitude: 77.62382,
      junctionType: 'flyover_interchange',
      laneCount: 8,
      hourlyCapacityPcu: 4200,
      isActive: true,
    });
  });

  it('returns 200 with an empty array when junctions table is empty', async () => {
    const baseUrl = await startServerWithMock(createJunctionMockPool({ listData: [] }));
    const response = await fetch(`${baseUrl}/api/v1/junctions`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.deepEqual(body.data, []);
    assert.equal(body.meta.count, 0);
    assert.equal(body.meta.apiVersion, 'v1');
  });

  it('returns sanitized 503 error when junctions query fails', async () => {
    const baseUrl = await startServerWithMock(
      createJunctionMockPool({
        throwErr: new Error('postgres://internal-failure'),
      }),
    );

    const response = await fetch(`${baseUrl}/api/v1/junctions`);
    const rawText = await response.text();
    const body = JSON.parse(rawText);

    assert.equal(response.status, 503);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'DATABASE_UNREACHABLE');
    assert.equal(body.error.message, 'Database query failed.');
    assert.equal(rawText.includes('postgres://'), false);
  });
});

describe('GET /api/v1/junctions/:id', () => {
  const validUuid = '22222222-2222-4222-8222-222222222222';

  it('returns 200 with the matching active junction for a valid UUID', async () => {
    let querySpy = null;
    const baseUrl = await startServerWithMock(
      createJunctionMockPool({
        singleData: {
          id: validUuid,
          code: 'BLR-HBL-01',
          name: 'Hebbal Flyover',
          corridor: 'Bellary Road',
          city: 'Bengaluru',
          latitude: 13.0358,
          longitude: 77.597,
          junction_type: 'flyover_interchange',
          lane_count: 6,
          hourly_capacity_pcu: 3600,
          is_active: true,
        },
        spy: (q) => {
          querySpy = q;
        },
      }),
    );

    const response = await fetch(`${baseUrl}/api/v1/junctions/${validUuid}`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(querySpy.params, [validUuid]);
    assert.match(querySpy.sql, /is_active = true/i);
    assert.equal(body.success, true);
    assert.equal(body.data.id, validUuid);
    assert.equal(body.data.code, 'BLR-HBL-01');
    assert.equal(body.meta.apiVersion, 'v1');
  });

  it('returns 404 when no active junction matches a valid UUID', async () => {
    const baseUrl = await startServerWithMock(createJunctionMockPool({ singleData: null }));
    const response = await fetch(`${baseUrl}/api/v1/junctions/${validUuid}`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'JUNCTION_NOT_FOUND');
  });

  it('returns 400 for an invalid UUID without querying the database', async () => {
    let queried = false;
    const baseUrl = await startServerWithMock(
      createJunctionMockPool({
        spy: () => {
          queried = true;
        },
      }),
    );

    const response = await fetch(`${baseUrl}/api/v1/junctions/not-a-uuid`);
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(queried, false);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'INVALID_ID');
  });

  it('returns sanitized 503 when single-junction query fails', async () => {
    const baseUrl = await startServerWithMock(
      createJunctionMockPool({
        throwErr: new Error('network error'),
      }),
    );

    const response = await fetch(`${baseUrl}/api/v1/junctions/${validUuid}`);
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'DATABASE_UNREACHABLE');
  });
});
