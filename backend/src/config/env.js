import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const VALID_NODE_ENVS = new Set(['development', 'test', 'production']);
const DEFAULT_PORT = 5000;
const DEFAULT_CORS_ORIGIN = 'http://localhost:3000,http://localhost:3100,http://localhost:5173';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRootDir = path.resolve(__dirname, '..', '..');

/**
 * Loads .env from backend/ if present without overwriting already-set env vars.
 */
export function loadDotenvFile() {
  const envPath = path.join(backendRootDir, '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

function parsePostgresUrl(rawValue, varName) {
  const trimmed = (rawValue ?? '').trim();
  if (!trimmed) return null;

  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error(`Invalid ${varName}. Expected a valid postgresql:// or postgres:// URL.`);
  }

  if (parsedUrl.protocol !== 'postgres:' && parsedUrl.protocol !== 'postgresql:') {
    throw new Error(
      `Invalid ${varName}. Protocol must be postgres: or postgresql:.`,
    );
  }

  if (!parsedUrl.hostname) {
    throw new Error(`Invalid ${varName}. Missing PostgreSQL hostname.`);
  }

  return trimmed;
}

/**
 * Parses and validates backend runtime environment configuration.
 *
 * @param {Record<string, string | undefined>} envSource
 * @param {{ requireDatabase?: boolean }} [options]
 */
export function loadEnv(envSource = process.env, options = {}) {
  const { requireDatabase = false } = options;

  const nodeEnv = (envSource.NODE_ENV || 'development').trim();
  if (!VALID_NODE_ENVS.has(nodeEnv)) {
    throw new Error(
      `Invalid NODE_ENV "${nodeEnv}". Expected one of: ${Array.from(VALID_NODE_ENVS).join(', ')}.`,
    );
  }

  const rawPort = envSource.PORT;
  let port = DEFAULT_PORT;
  if (rawPort !== undefined && String(rawPort).trim() !== '') {
    const trimmedPort = String(rawPort).trim();
    if (!/^\d+$/.test(trimmedPort)) {
      throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`);
    }
    port = Number(trimmedPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`);
    }
  }

  const rawCorsOrigin = (envSource.CORS_ORIGIN || DEFAULT_CORS_ORIGIN).trim();
  const corsOrigins = rawCorsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (corsOrigins.length === 0) {
    throw new Error('Invalid CORS_ORIGIN. Provide at least one valid origin.');
  }

  const databaseUrl = parsePostgresUrl(envSource.DATABASE_URL, 'DATABASE_URL');
  const directUrl = parsePostgresUrl(envSource.DIRECT_URL, 'DIRECT_URL');

  if (requireDatabase && !databaseUrl) {
    throw new Error('Missing required database configuration variable: DATABASE_URL.');
  }

  const isServerless = Boolean(envSource.VERCEL);

  return Object.freeze({
    nodeEnv,
    port,
    corsOrigins,
    databaseUrl,
    directUrl,
    databaseConfigured: Boolean(databaseUrl),
    isServerless,
  });
}
