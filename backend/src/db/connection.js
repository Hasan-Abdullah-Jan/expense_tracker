import { attachDatabasePool } from '@vercel/functions';
import { MongoClient } from 'mongodb';
import { CATEGORIES, TITLE_MAX, TYPES } from '../config/constants.js';
import { env } from '../config/env.js';

let client;
let ready;

function getClient() {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  }
  if (!client) {
    client = new MongoClient(env.mongoUri, {
      maxPoolSize: 5,
      // Fail with an error instead of leaving a request hanging.
      serverSelectionTimeoutMS: 5_000,
      socketTimeoutMS: 20_000,
    });
    // Lets Vercel close idle connections before it pauses the server.
    if (process.env.VERCEL) attachDatabasePool(client);
  }
  return client;
}

// MongoDB accepts any document by default. This schema repeats the API's rules
// inside the database, so bad data cannot get in from anywhere else either.
const VALIDATOR = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['title', 'amount', 'category', 'date', 'type', 'createdAt', 'updatedAt'],
    additionalProperties: false,
    properties: {
      _id: { bsonType: 'objectId' },
      title: { bsonType: 'string', minLength: 1, maxLength: TITLE_MAX },
      amount: { bsonType: 'number', minimum: 0, exclusiveMinimum: true },
      category: { enum: CATEGORIES },
      date: { bsonType: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
      type: { enum: TYPES },
      createdAt: { bsonType: 'date' },
      updatedAt: { bsonType: 'date' },
    },
  },
};

const ALREADY_EXISTS = 48;

async function prepare() {
  const db = getClient().db(env.mongoDb);
  try {
    await db.createCollection('expenses', { validator: VALIDATOR });
  } catch (error) {
    if (error.code !== ALREADY_EXISTS) throw error;
  }
  const expenses = db.collection('expenses');
  await expenses.createIndex({ date: -1, _id: -1 });
  return expenses;
}

/**
 * Returns the expenses collection, creating it on first use.
 * A failed attempt is forgotten, so the next request tries again.
 */
export function getExpenses() {
  ready ??= prepare().catch((error) => {
    // A client that failed to connect stays closed for good, so the next
    // request needs a new one.
    closeConnection().catch(() => {});
    throw error;
  });
  return ready;
}

export async function ping() {
  await getExpenses();
  await getClient().db(env.mongoDb).command({ ping: 1 });
}

export async function closeConnection() {
  const closing = client;
  client = undefined;
  ready = undefined;
  await closing?.close();
}
