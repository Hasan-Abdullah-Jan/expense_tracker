import { toDateString } from './format.js';
import { CATEGORIES } from './rules.js';

// Sums are done in whole paisa, because 0.1 + 0.2 is not 0.3 in JavaScript.
const toPaisa = (amount) => Math.round(amount * 100);

export function summarize(entries) {
  let income = 0;
  let expense = 0;
  for (const entry of entries) {
    if (entry.type === 'Income') income += toPaisa(entry.amount);
    else expense += toPaisa(entry.amount);
  }
  return { income: income / 100, expense: expense / 100, balance: (income - expense) / 100 };
}

export function inPeriod(entries, period, today = new Date()) {
  if (period === 'all') return entries;
  const year = today.getFullYear();
  const month = today.getMonth();
  const prefix = {
    'this-month': toDateString(new Date(year, month, 1)).slice(0, 7),
    'last-month': toDateString(new Date(year, month - 1, 1)).slice(0, 7),
    'this-year': String(year),
  }[period];
  return entries.filter((entry) => entry.date.startsWith(prefix));
}

const COMPARE = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
  oldest: (a, b) => a.date.localeCompare(b.date) || a.id - b.id,
  highest: (a, b) => b.amount - a.amount || b.id - a.id,
  lowest: (a, b) => a.amount - b.amount || b.id - a.id,
};

export function filterAndSort(entries, { category, type, search, sort }) {
  const needle = search.trim().toLowerCase();
  return entries
    .filter(
      (entry) =>
        (category === 'All' || entry.category === category) &&
        (type === 'All' || entry.type === type) &&
        (!needle || entry.title.toLowerCase().includes(needle)),
    )
    .sort(COMPARE[sort]);
}

/** Spending per category, always in the same order so rows do not jump around. */
export function spendingByCategory(entries) {
  const spending = entries.filter((entry) => entry.type === 'Expense');
  const total = summarize(spending).expense;
  return CATEGORIES.map((category) => {
    const amount = summarize(spending.filter((entry) => entry.category === category)).expense;
    return { category, amount, share: total ? amount / total : 0 };
  });
}

/** Income and expense for each of the last `count` months, oldest first. */
export function monthlyFlow(entries, count = 6, today = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const first = new Date(today.getFullYear(), today.getMonth() - (count - 1 - index), 1);
    const key = toDateString(first).slice(0, 7);
    return { key, ...summarize(entries.filter((entry) => entry.date.startsWith(key))) };
  });
}

export function groupByMonth(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const key = entry.date.slice(0, 7);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  return [...groups].map(([key, items]) => ({ key, items, ...summarize(items) }));
}

/** Evenly spaced axis values that end at or above `max`, e.g. 0, 20000, 40000, 60000. */
export function axisTicks(max, steps = 3) {
  if (max <= 0) return [0];
  const rough = max / steps;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * magnitude).find((n) => n >= rough);
  const ticks = [0];
  while (ticks.at(-1) < max) ticks.push(ticks.length * step);
  return ticks;
}
