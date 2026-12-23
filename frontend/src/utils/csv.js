import { toDateString } from './format.js';

const COLUMNS = ['date', 'title', 'category', 'type', 'amount'];

function cell(value) {
  let text = String(value);
  // A leading =, +, - or @ would be run as a formula by Excel.
  if (typeof value === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(entries) {
  const rows = entries.map((entry) => COLUMNS.map((column) => cell(entry[column])).join(','));
  return [COLUMNS.join(','), ...rows].join('\r\n');
}

export function downloadCsv(entries) {
  // The byte order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(
    new Blob(['\ufeff', toCsv(entries)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `hisaab-${toDateString()}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
