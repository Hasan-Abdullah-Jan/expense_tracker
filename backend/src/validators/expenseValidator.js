import {
  AMOUNT_MAX, CATEGORIES, DATE_MAX, DATE_MIN, TITLE_MAX, TYPES,
} from '../config/constants.js';

const isBlank = (value) =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

function oneOf(label, options) {
  return (value) =>
    options.includes(value)
      ? { value }
      : { error: `${label} must be one of: ${options.join(', ')}` };
}

// Each rule receives a non-blank value and returns either { value } or { error }.
const RULES = {
  title(value) {
    if (typeof value !== 'string') return { error: 'Title must be text' };
    const title = value.trim();
    if (title.length > TITLE_MAX) {
      return { error: `Title must be ${TITLE_MAX} characters or fewer` };
    }
    if (/[\u0000-\u001f\u007f]/.test(title)) {
      return { error: 'Title contains characters that are not allowed' };
    }
    return { value: title };
  },

  amount(value) {
    const isNumeric =
      typeof value === 'number' ||
      (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim()));
    const amount = Number(value);
    if (!isNumeric || !Number.isFinite(amount)) return { error: 'Amount must be a number' };
    if (amount <= 0) return { error: 'Amount must be greater than 0' };
    if (amount > AMOUNT_MAX) return { error: 'Amount is too large' };
    if (Number(amount.toFixed(2)) !== amount) {
      return { error: 'Amount can have at most 2 decimal places' };
    }
    return { value: amount };
  },

  category: oneOf('Category', CATEGORIES),

  date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return { error: 'Date must be in YYYY-MM-DD format' };
    }
    // Round-tripping catches days that do not exist, such as 2026-02-30.
    const parsed = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      return { error: 'Date is not a real calendar date' };
    }
    if (value < DATE_MIN || value > DATE_MAX) {
      return { error: `Date must be between ${DATE_MIN} and ${DATE_MAX}` };
    }
    return { value };
  },

  type: oneOf('Type', TYPES),
};

const LABELS = {
  title: 'Title', amount: 'Amount', category: 'Category', date: 'Date', type: 'Type',
};

/**
 * Validates a request body.
 * With `partial: true` (PATCH) missing fields are skipped, but a field that is
 * sent must still be valid. Unknown fields are ignored.
 */
export function validateExpense(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: { body: 'Request body must be a JSON object' } };
  }

  const values = {};
  const errors = {};

  for (const [field, rule] of Object.entries(RULES)) {
    if (partial && body[field] === undefined) continue;
    if (isBlank(body[field])) {
      errors[field] = `${LABELS[field]} is required`;
      continue;
    }
    const result = rule(body[field]);
    if (result.error) errors[field] = result.error;
    else values[field] = result.value;
  }

  if (partial && !Object.keys(values).length && !Object.keys(errors).length) {
    errors.body = `Send at least one field to update: ${Object.keys(RULES).join(', ')}`;
  }

  return Object.keys(errors).length ? { errors } : { values };
}

/** Validates the optional ?category= &type= &search= &from= &to= filters. */
export function validateFilters(queryParams) {
  const errors = {};
  const values = {};
  for (const field of ['category', 'type']) {
    if (isBlank(queryParams[field])) continue;
    const result = RULES[field](queryParams[field]);
    if (result.error) errors[field] = result.error;
    else values[field] = result.value;
  }
  if (!isBlank(queryParams.search)) {
    const result = RULES.title(queryParams.search);
    if (result.error) errors.search = 'Search text is not valid';
    else values.search = result.value;
  }
  for (const field of ['from', 'to']) {
    if (isBlank(queryParams[field])) continue;
    const result = RULES.date(queryParams[field]);
    if (result.error) errors[field] = result.error.replace('Date', `"${field}"`);
    else values[field] = result.value;
  }
  if (values.from && values.to && values.from > values.to) {
    errors.from = '"from" must not be later than "to"';
  }
  return Object.keys(errors).length ? { errors } : { values };
}

/** Returns the id, or null for anything that is not shaped like a MongoDB ObjectId. */
export function parseId(raw) {
  return /^[0-9a-f]{24}$/i.test(raw) ? raw : null;
}
