import { ObjectId } from 'mongodb';
import { CATEGORIES } from '../config/constants.js';
import { getExpenses } from './connection.js';

/** MongoDB calls the key `_id`. The API calls it `id`. */
function toExpense(document) {
  if (!document) return null;
  const { _id, title, amount, category, date, type, createdAt, updatedAt } = document;
  return { id: _id.toString(), title, amount, category, date, type, createdAt, updatedAt };
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildFilter({ category, type, search, from, to }) {
  const filter = {};
  if (category) filter.category = category;
  if (type) filter.type = type;
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };
  // Dates are stored as 'YYYY-MM-DD', which sorts and compares in date order.
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  return filter;
}

export async function findAll(filters = {}) {
  const expenses = await getExpenses();
  const documents = await expenses.find(buildFilter(filters)).sort({ date: -1, _id: -1 }).toArray();
  return documents.map(toExpense);
}

export async function findById(id) {
  const expenses = await getExpenses();
  return toExpense(await expenses.findOne({ _id: new ObjectId(id) }));
}

export async function create({ title, amount, category, date, type }) {
  const expenses = await getExpenses();
  const now = new Date();
  const document = { title, amount, category, date, type, createdAt: now, updatedAt: now };
  const { insertedId } = await expenses.insertOne(document);
  return toExpense({ ...document, _id: insertedId });
}

/** Changes only the fields in `changes`. Returns null if the record is gone. */
export async function update(id, changes) {
  const expenses = await getExpenses();
  const document = await expenses.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...changes, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  return toExpense(document);
}

export async function remove(id) {
  const expenses = await getExpenses();
  const { deletedCount } = await expenses.deleteOne({ _id: new ObjectId(id) });
  return deletedCount === 1;
}

/** Totals for the matching records, added up by the database. */
export async function summarize(filters = {}) {
  const expenses = await getExpenses();
  const groups = await expenses
    .aggregate([
      { $match: buildFilter(filters) },
      {
        $group: {
          _id: { type: '$type', category: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  // Floating point sums can end in ...0000001, so results are rounded to paisa.
  const round = (value) => Math.round(value * 100) / 100;
  const sum = (key, matches) =>
    groups.filter((group) => matches(group._id)).reduce((total, group) => total + group[key], 0);

  const totalIncome = round(sum('total', ({ type }) => type === 'Income'));
  const totalExpense = round(sum('total', ({ type }) => type === 'Expense'));
  return {
    totalIncome,
    totalExpense,
    balance: round(totalIncome - totalExpense),
    count: sum('count', () => true),
    expenseByCategory: Object.fromEntries(
      CATEGORIES.map((name) => [
        name,
        round(sum('total', ({ type, category }) => type === 'Expense' && category === name)),
      ]),
    ),
  };
}
