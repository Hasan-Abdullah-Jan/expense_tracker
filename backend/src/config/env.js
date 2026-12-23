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

// Puts MONGODB_PASSWORD into the connection string. The password can then be
// pasted exactly as MongoDB Atlas shows it, because it is URL-encoded here.
export function withPassword(uri, password) {
  if (!password?.trim()) return uri;
  return uri.replace(
    /^(mongodb(?:\+srv)?:\/\/[^:@/]+)(?::[^@/]*)?@/,
    (match, start) => `${start}:${encodeURIComponent(password.trim())}@`,
  );
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: withPassword(process.env.MONGODB_URI || '', process.env.MONGODB_PASSWORD),
  mongoDb: process.env.MONGODB_DB || 'hisaab',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN || DEFAULT_ORIGINS),
};
