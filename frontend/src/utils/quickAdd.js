import { toDateString } from './format.js';

// Turns a sentence such as "chai 450 yesterday" into a ready-made entry.

const KEYWORDS = {
  Food: 'chai tea coffee breakfast lunch dinner biryani karahi pizza burger shawarma samosa samosas snack snacks grocery groceries milk bread fruit fruits vegetables meat restaurant cafe canteen food',
  Travel: 'petrol fuel diesel bus taxi cab careem uber indrive yango bykea rickshaw train metro flight ticket fare ride parking toll trip travel hotel',
  Bills: 'rent hostel electricity gas water internet wifi bill bills phone mobile recharge easyload subscription netflix spotify fee fees insurance',
};
const INCOME_WORDS = 'salary allowance income stipend scholarship bonus refund freelance received earned got pocket money'.split(' ');

const CATEGORY_BY_WORD = new Map(
  Object.entries(KEYWORDS).flatMap(([category, words]) => words.split(' ').map((word) => [word, category])),
);

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_PATTERN =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Finds the latest earlier entry with the same title. `history` is newest first. */
function findPast(title, history) {
  const wanted = title.trim().toLowerCase();
  return wanted ? history.find((entry) => entry.title.toLowerCase() === wanted) : undefined;
}

/** Your own past entries win over the built-in word list. Null when unsure. */
export function guessCategory(title, history = []) {
  const past = findPast(title, history);
  if (past) return past.category;
  const known = words(title).find((word) => CATEGORY_BY_WORD.has(word));
  return known ? CATEGORY_BY_WORD.get(known) : null;
}

function daysBefore(today, days) {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
}

/** "5 dec" means the most recent 5 December. Returns null for days like 31 feb. */
function dayInMonth(day, monthName, year, today) {
  const month = MONTHS.indexOf(monthName.slice(0, 3).toLowerCase());
  let date = new Date(year ?? today.getFullYear(), month, day);
  if (!year && date > today) date = new Date(today.getFullYear() - 1, month, day);
  return date.getDate() === day && date.getMonth() === month ? date : null;
}

// Each rule returns a Date, or null when the match is not a real date after all.
const DATE_RULES = [
  [/\b(\d{4})-(\d{2})-(\d{2})\b/, ([, y, m, d]) => {
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return date.getMonth() === Number(m) - 1 && date.getDate() === Number(d) ? date : null;
  }],
  [/\bday before yesterday\b/i, (_, today) => daysBefore(today, 2)],
  [/\byesterday\b/i, (_, today) => daysBefore(today, 1)],
  [/\b(?:today|tonight)\b/i, (_, today) => daysBefore(today, 0)],
  [/\b(\d{1,3}) days? ago\b/i, ([, days], today) => daysBefore(today, Number(days))],
  [
    new RegExp(`\\b(?:on )?(\\d{1,2})(?:st|nd|rd|th)? (${MONTH_PATTERN})\\b(?: (20\\d{2})\\b)?`, 'i'),
    ([, day, month, year], today) => dayInMonth(Number(day), month, year && Number(year), today),
  ],
  [
    new RegExp(`\\b(?:on )?(${MONTH_PATTERN}) (\\d{1,2})(?:st|nd|rd|th)?(?![\\d.,])\\b`, 'i'),
    ([, month, day], today) => dayInMonth(Number(day), month, undefined, today),
  ],
  [
    new RegExp(`\\b(?:on |last )?(${WEEKDAYS.join('|')})\\b`, 'i'),
    ([, name], today) =>
      daysBefore(today, (today.getDay() - WEEKDAYS.indexOf(name.toLowerCase()) + 7) % 7 || 7),
  ],
];

function takeDate(text, today) {
  for (const [pattern, read] of DATE_RULES) {
    const match = text.match(pattern);
    const date = match && read(match, today);
    if (date) return { date: toDateString(date), rest: text.replace(match[0], ' ') };
  }
  return { date: toDateString(today), rest: text };
}

function takeAmount(text) {
  const pattern = new RegExp(
    String.raw`(?<=^|\s)([+-])?\s?(?:rs\.?\s?|pkr\s?)?([+-])?(\d[\d,]*(?:\.\d+)?)(k)?(?:\s?(?:rs|pkr|rupees|/-))?(?=\s|$)` +
      `(?!\\s+(?:${MONTH_PATTERN})\\b)`, // the 31 in "31 feb" is not a price
    'gi',
  );
  // With several numbers, as in "bus 22 150", the last one is the price.
  const match = [...text.matchAll(pattern)].at(-1);
  if (!match) return { amount: '', sign: '', rest: text };
  const value = Number(match[3].replaceAll(',', '')) * (match[4] ? 1000 : 1);
  return {
    amount: String(Math.round(value * 1000) / 1000),
    sign: match[1] || match[2] || '',
    rest: `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length)}`,
  };
}

export function parseQuickAdd(text, history = [], today = new Date()) {
  const dated = takeDate(text, today);
  const { amount, sign, rest } = takeAmount(dated.rest);

  const spoken = rest.replace(/\s+/g, ' ').trim();
  const plain = spoken
    .replace(/^(?:i )?(?:spent|paid|received|earned|got|bought)\b\s*/i, '')
    .replace(/^(?:on|for|from)\b\s*/i, '')
    .replace(/\s*\b(?:on|for|from)$/i, '')
    .trim();
  const title = plain.charAt(0).toUpperCase() + plain.slice(1);

  const past = findPast(title, history);
  let type = 'Expense';
  if (sign) type = sign === '+' ? 'Income' : 'Expense';
  else if (past) type = past.type;
  else if (words(spoken).some((word) => INCOME_WORDS.includes(word))) type = 'Income';

  return { title, amount, category: guessCategory(title, history) ?? 'Other', date: dated.date, type };
}

/** Past titles that match what is being typed, or the most used ones if nothing is. */
export function suggestTitles(typed, history, limit = 4) {
  const needle = typed.trim().toLowerCase();
  const found = new Map();
  for (const entry of history) {
    const key = entry.title.toLowerCase();
    if (key === needle || !key.includes(needle)) continue;
    const seen = found.get(key);
    if (seen) seen.uses += 1;
    else found.set(key, { entry, uses: 1 });
  }
  return [...found.values()]
    .sort((a, b) => b.uses - a.uses)
    .slice(0, limit)
    .map(({ entry }) => entry);
}
