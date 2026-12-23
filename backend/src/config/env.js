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
  mongoUri: process.env.MONGODB_URI || '',
  mongoDb: process.env.MONGODB_DB || 'hisaab',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN || DEFAULT_ORIGINS),
};
