import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as analytics from '../src/utils/analytics.js';
import { toCsv } from '../src/utils/csv.js';
import { formatMoney } from '../src/utils/format.js';
import { guillochePaths } from '../src/utils/guilloche.js';
import { guessCategory, parseQuickAdd, suggestTitles } from '../src/utils/quickAdd.js';
import { validateForm } from '../src/utils/rules.js';

const entry = (id, type, amount, category, date, title = `t${id}`) => ({ id, type, amount, category, date, title });
const entries = [
  entry(1, 'Income', 1000, 'Other', '2026-01-10'),
  entry(2, 'Expense', 0.1, 'Food', '2026-01-12'),
  entry(3, 'Expense', 0.2, 'Food', '2025-12-31'),
];
const january = new Date(2026, 0, 15);

test('totals are exact to the paisa', () => {
  assert.deepEqual(analytics.summarize(entries), { income: 1000, expense: 0.3, balance: 999.7 });
  assert.deepEqual(analytics.summarize([]), { income: 0, expense: 0, balance: 0 });
});

test('periods work across a year boundary', () => {
  const ids = (period) => analytics.inPeriod(entries, period, january).map((e) => e.id);
  assert.deepEqual(ids('all'), [1, 2, 3]);
  assert.deepEqual(ids('this-month'), [1, 2]);
  assert.deepEqual(ids('last-month'), [3]);
  assert.deepEqual(ids('this-year'), [1, 2]);
  assert.deepEqual(
    analytics.monthlyFlow(entries, 3, new Date(2026, 0, 31)).map((m) => m.key),
    ['2025-11', '2025-12', '2026-01'],
  );
});

test('filters combine, and sorting does not change the source list', () => {
  const base = { category: 'All', type: 'All', search: '', sort: 'highest' };
  assert.deepEqual(analytics.filterAndSort(entries, base).map((e) => e.id), [1, 3, 2]);
  assert.deepEqual(analytics.filterAndSort(entries, { ...base, category: 'Food', search: ' T2 ' }).map((e) => e.id), [2]);
  assert.deepEqual(entries.map((e) => e.id), [1, 2, 3]);
});

test('axis ticks cover the largest value', () => {
  for (const max of [0.5, 1, 7, 999, 48000, 99999999]) {
    const ticks = analytics.axisTicks(max);
    assert.ok(ticks.at(-1) >= max && ticks.length <= 5, `${max}: ${ticks}`);
  }
  assert.deepEqual(analytics.axisTicks(0), [0]);
});

test('form validation accepts good input and explains bad input', () => {
  const good = { title: ' Rent ', amount: '16,000.50', category: 'Bills', date: '2026-01-01', type: 'Expense' };
  assert.deepEqual(validateForm(good).values, { ...good, title: 'Rent', amount: 16000.5 });
  for (const amount of ['', '0', '-4', 'abc', '1.234', '1e9', '999999999']) {
    assert.ok(validateForm({ ...good, amount }).errors.amount, amount);
  }
  const { errors } = validateForm({ title: ' ', amount: '', category: '', date: '', type: 'Expense' });
  assert.deepEqual(Object.keys(errors).sort(), ['amount', 'category', 'date', 'title']);
});

test('money, CSV and pattern output', () => {
  assert.equal(formatMoney(-80.5), '−Rs\u00a080.50');
  assert.equal(formatMoney(1250), 'Rs\u00a01,250');
  const csv = toCsv([entry(1, 'Expense', 5, 'Food', '2026-01-01', '=SUM("A1", 2)')]);
  assert.equal(csv.split('\r\n')[1], `2026-01-01,"'=SUM(""A1"", 2)",Food,Expense,5`);
  assert.ok(guillochePaths({}).every((path) => !path.includes('NaN')));
});

test('single months can be selected and compared', () => {
  assert.deepEqual(analytics.inPeriod(entries, '2025-12', january).map((e) => e.id), [3]);
  assert.equal(analytics.monthOf('last-month', january), '2025-12');
  assert.equal(analytics.monthOf('this-year', january), null);
  assert.equal(analytics.monthBefore('2026-01'), '2025-12');
});

// Thursday 15 January 2026
const parse = (text, history = []) => {
  const { title, amount, category, date, type } = parseQuickAdd(text, history, january);
  return [title, amount, category, date, type].join(' | ');
};

test('quick add understands everyday phrases', () => {
  const cases = {
    'chai 450 yesterday': 'Chai | 450 | Food | 2026-01-14 | Expense',
    '450 chai': 'Chai | 450 | Food | 2026-01-15 | Expense',
    'salary +48,000': 'Salary | 48000 | Other | 2026-01-15 | Income',
    'design project +18k': 'Design project | 18000 | Other | 2026-01-15 | Income',
    'rent rs 16500 on 4 jan': 'Rent | 16500 | Bills | 2026-01-04 | Expense',
    'petrol 3200.50 dec 28': 'Petrol | 3200.5 | Travel | 2025-12-28 | Expense',
    'spent 900 on lunch monday': 'Lunch | 900 | Food | 2026-01-12 | Expense',
    'bus 22 150': 'Bus 22 | 150 | Travel | 2026-01-15 | Expense',
    'received 5000 from Ali 3 days ago': 'Ali | 5000 | Other | 2026-01-12 | Income',
    'pizza 1200 thursday': 'Pizza | 1200 | Food | 2026-01-08 | Expense',
    'gift 2026-01-02 700': 'Gift | 700 | Other | 2026-01-02 | Expense',
  };
  for (const [text, expected] of Object.entries(cases)) assert.equal(parse(text), expected, text);
});

test('quick add leaves unclear parts empty instead of inventing them', () => {
  assert.equal(parse('chai'), 'Chai |  | Food | 2026-01-15 | Expense');
  assert.equal(parse('500'), ' | 500 | Other | 2026-01-15 | Expense');
  assert.equal(parse('thing 31 feb'), 'Thing 31 feb |  | Other | 2026-01-15 | Expense');
  assert.equal(parse('mp3 player'), 'Mp3 player |  | Other | 2026-01-15 | Expense');
});

test('past entries teach categories and suggestions', () => {
  const history = [
    entry(3, 'Expense', 5, 'Bills', '2026-01-03', 'Gym'),
    entry(2, 'Income', 5, 'Other', '2026-01-02', 'Tuition'),
    entry(1, 'Expense', 5, 'Bills', '2026-01-01', 'Gym'),
  ];
  assert.equal(guessCategory('gym', history), 'Bills');
  assert.equal(guessCategory('mystery'), null);
  assert.equal(parse('tuition 9000', history), 'Tuition | 9000 | Other | 2026-01-15 | Income');
  assert.deepEqual(suggestTitles('', history).map((e) => e.title), ['Gym', 'Tuition']);
  assert.deepEqual(suggestTitles('tui', history).map((e) => e.title), ['Tuition']);
});
