// Adds sample entries: npm run seed
// Refuses to run on a table that already has data unless --force is passed.
import { closePool } from '../src/db/pool.js';
import * as expenses from '../src/db/expenseRepository.js';
import { ensureSchema } from '../src/db/schema.js';
import { sampleExpenses } from './sampleData.js';

try {
  await ensureSchema();
  const existing = await expenses.findAll();
  if (existing.length && !process.argv.includes('--force')) {
    console.log(`Table already has ${existing.length} entries. Nothing added (use --force to add anyway).`);
  } else {
    const samples = sampleExpenses();
    for (const sample of samples) await expenses.create(sample);
    console.log(`Added ${samples.length} sample entries.`);
  }
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await closePool();
}
