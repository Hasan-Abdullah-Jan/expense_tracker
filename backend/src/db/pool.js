import pg from 'pg';
import { env } from '../config/env.js';

// Return DATE columns as plain 'YYYY-MM-DD' strings. The default converts them
// to JavaScript Dates, which can move an entry to the previous day depending on
// the server's timezone.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);
// NUMERIC arrives as a string. Amounts are capped well inside the safe range.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

let pool;

function buildConfig() {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
  }
  const url = new URL(env.databaseUrl);
  const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
  // sslmode in the URL would override the ssl object below, so drop it.
  url.searchParams.delete('sslmode');

  let ssl = false;
  if (!isLocal) {
    // Traffic is always encrypted. Supabase signs its certificate with its own
    // CA, so full verification is only possible when that CA is supplied.
    ssl = env.databaseCa
      ? { ca: env.databaseCa, rejectUnauthorized: true }
      : { rejectUnauthorized: false };
  }

  return {
    connectionString: url.toString(),
    ssl,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  };
}

export function getPool() {
  if (!pool) {
    pool = new pg.Pool(buildConfig());
    // Without this listener a dropped idle connection would crash the process.
    pool.on('error', (error) => console.error('Idle database client error:', error.message));
  }
  return pool;
}

export function query(text, params) {
  return getPool().query(text, params);
}

export async function closePool() {
  if (pool) await pool.end();
  pool = undefined;
}
