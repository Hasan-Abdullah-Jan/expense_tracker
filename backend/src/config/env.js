import 'dotenv/config';

const DEFAULT_ORIGINS = 'http://localhost:5173,http://localhost:4173';

// "https://site.com/" and "https://site.com" are the same origin to a person,
// but not to a browser, so trailing slashes are removed.
function parseOrigins(value) {
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  // POSTGRES_URL is the name used by the Supabase integration on Vercel.
  databaseUrl: process.env.DATABASE_URL || process.env.POSTGRES_URL || '',
  databaseCa: process.env.DATABASE_CA_CERT || '',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN || DEFAULT_ORIGINS),
};
