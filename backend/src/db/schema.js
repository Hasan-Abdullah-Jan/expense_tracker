import { getPool } from './pool.js';

// The CHECK constraints repeat the API's rules so that bad data cannot get in
// even if someone edits the table by hand.
const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS expenses (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title       VARCHAR(100)  NOT NULL CHECK (length(trim(title)) > 0),
    amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    category    VARCHAR(20)   NOT NULL CHECK (category IN ('Food', 'Travel', 'Bills', 'Other')),
    date        DATE          NOT NULL,
    type        VARCHAR(10)   NOT NULL CHECK (type IN ('Income', 'Expense')),
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS expenses_date_idx ON expenses (date DESC, id DESC);
`;

// Supabase publishes tables in the public schema through its own REST API.
// Row level security with no policies closes that door, which leaves this
// server (the table owner) as the only way to reach the data.
const LOCK_DOWN_SQL = 'ALTER TABLE expenses ENABLE ROW LEVEL SECURITY';

async function createSchema() {
  const { rows } = await getPool().query(
    "SELECT relrowsecurity AS ready FROM pg_class WHERE oid = to_regclass('expenses')",
  );
  if (rows[0]?.ready) return;

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    // Two instances starting together must not both create the table.
    await client.query('SELECT pg_advisory_xact_lock(727001)');
    await client.query(SCHEMA_SQL);
    await client.query(LOCK_DOWN_SQL);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

let ready;

/** Creates the table on first use. A failed attempt is retried on the next call. */
export function ensureSchema() {
  ready ??= createSchema().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}
