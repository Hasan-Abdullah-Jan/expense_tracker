import { ensureSchema } from '../db/schema.js';

/** Makes sure the expenses table exists before a route tries to use it. */
export async function requireDatabase(req, res, next) {
  try {
    await ensureSchema();
    next();
  } catch (error) {
    next(error);
  }
}
