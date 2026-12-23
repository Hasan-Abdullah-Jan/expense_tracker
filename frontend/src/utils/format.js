const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/** 1250 → "Rs 1,250", -80.5 → "−Rs 80.50" (non-breaking space, real minus sign). */
export function formatMoney(value) {
  const size = Math.abs(value);
  const digits = Number.isInteger(size) ? whole.format(size) : exact.format(size);
  return `${value < 0 ? '−' : ''}Rs\u00a0${digits}`;
}

export const formatCompact = (value) => compact.format(value);

/** Reads 'YYYY-MM-DD' as a local date. `new Date(text)` would read it as UTC. */
export function parseDate(text) {
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Formats a local Date as 'YYYY-MM-DD'. */
export function toDateString(date = new Date()) {
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const formatMonth = (text, month = 'long') =>
  parseDate(`${text.slice(0, 7)}-01`).toLocaleDateString('en-GB', { month, year: 'numeric' });

export const formatDate = (text) =>
  parseDate(text).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
