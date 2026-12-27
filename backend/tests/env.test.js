import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadEnv } from '../src/config/env.js';

const SAMPLE_POOLED_URL = 'postgresql://neondb_owner:pass@ep-demo-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';
const SAMPLE_DIRECT_URL = 'postgresql://neondb_owner:pass@ep-demo.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

describe('Environment configuration validation', () => {
  it('applies safe defaults when optional variables are omitted', () => {
    const config = loadEnv({});

    assert.equal(config.nodeEnv, 'development');
    assert.equal(config.port, 5000);
    assert.deepEqual(config.corsOrigins, [
      'http://localhost:3000',
      'http://localhost:3100',
      'http://localhost:5173',
    ]);
    assert.equal(config.databaseUrl, null);
    assert.equal(config.directUrl, null);
    assert.equal(config.databaseConfigured, false);
  });

  it('parses valid explicit configuration', () => {
    const config = loadEnv({
      NODE_ENV: 'production',
      PORT: '8080',
      CORS_ORIGIN: 'http://localhost:5173, https://trafficpulse.example.com',
      DATABASE_URL: SAMPLE_POOLED_URL,
      DIRECT_URL: SAMPLE_DIRECT_URL,
    });

    assert.equal(config.nodeEnv, 'production');
    assert.equal(config.port, 8080);
    assert.deepEqual(config.corsOrigins, [
      'http://localhost:5173',
      'https://trafficpulse.example.com',
    ]);
    assert.equal(config.databaseUrl, SAMPLE_POOLED_URL);
    assert.equal(config.directUrl, SAMPLE_DIRECT_URL);
    assert.equal(config.databaseConfigured, true);
  });

  it('rejects invalid PORT values', () => {
    assert.throws(() => loadEnv({ PORT: 'abc' }), /Invalid PORT/);
    assert.throws(() => loadEnv({ PORT: '0' }), /Invalid PORT/);
    assert.throws(() => loadEnv({ PORT: '65536' }), /Invalid PORT/);
  });

  it('rejects unsupported NODE_ENV values', () => {
    assert.throws(() => loadEnv({ NODE_ENV: 'staging' }), /Invalid NODE_ENV/);
  });

  it('rejects invalid DATABASE_URL and DIRECT_URL values', () => {
    assert.throws(() => loadEnv({ DATABASE_URL: 'not-a-valid-url' }), /Invalid DATABASE_URL/);
    assert.throws(() => loadEnv({ DATABASE_URL: 'https://example.com' }), /Protocol must be postgres: or postgresql:/);
    assert.throws(() => loadEnv({ DIRECT_URL: 'mysql://localhost/db' }), /Protocol must be postgres: or postgresql:/);
  });

  it('throws when DATABASE_URL is missing and requireDatabase is true', () => {
    assert.throws(
      () => loadEnv({}, { requireDatabase: true }),
      /Missing required database configuration variable: DATABASE_URL/,
    );
  });
});
