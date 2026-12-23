// The same rules the API enforces. Checking here first gives instant feedback;
// the server still has the final say.
export const CATEGORIES = ['Food', 'Travel', 'Bills', 'Other'];
export const TYPES = ['Income', 'Expense'];
export const TITLE_MAX = 100;
const AMOUNT_MAX = 99_999_999.99;

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Returns { values } ready to send, or { errors } keyed by field. */
export function validateForm(form) {
  const errors = {};
  const title = form.title.trim();
  const amountText = String(form.amount).replace(/[,\s]/g, '');
  const amount = Number(amountText);

  if (!title) errors.title = 'Enter a title';
  else if (title.length > TITLE_MAX) errors.title = `Keep the title under ${TITLE_MAX} characters`;

  if (!amountText) errors.amount = 'Enter an amount';
  else if (!/^-?(\d+\.?\d*|\.\d+)$/.test(amountText)) errors.amount = 'Use numbers only, like 1250.50';
  else if (amount <= 0) errors.amount = 'Amount must be more than 0';
  else if (amount > AMOUNT_MAX) errors.amount = 'That amount is too large';
  else if (/\.\d{3,}$/.test(amountText)) errors.amount = 'Use at most 2 decimal places';

  if (!CATEGORIES.includes(form.category)) errors.category = 'Pick a category';
  if (!TYPES.includes(form.type)) errors.type = 'Pick income or expense';

  if (!form.date) errors.date = 'Pick a date';
  else if (!isRealDate(form.date) || form.date < '1970-01-01' || form.date > '2100-12-31') {
    errors.date = 'Pick a valid date';
  }

  if (Object.keys(errors).length) return { errors };
  return { values: { title, amount, category: form.category, date: form.date, type: form.type } };
}
