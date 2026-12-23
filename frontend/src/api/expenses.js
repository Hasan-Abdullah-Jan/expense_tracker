const FALLBACK = import.meta.env.DEV ? 'http://localhost:5000' : '';
const BASE_URL = (import.meta.env.VITE_API_URL || FALLBACK).replace(/\/+$/, '');
const TIMEOUT_MS = 20_000;

/** An error whose message is safe to show to the user. */
export class ApiError extends Error {
  constructor(message, { status = 0, fields = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  if (!BASE_URL) {
    throw new ApiError('The app is missing its server address (VITE_API_URL).');
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}/api/expenses${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new ApiError(
      error.name === 'TimeoutError'
        ? 'The server took too long to answer. Please try again.'
        : 'Could not reach the server. Check your connection and try again.',
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.message ?? 'The server could not complete that request.', {
      status: response.status,
      fields: data?.errors,
    });
  }
  return data;
}

export const fetchExpenses = () => request('');
export const createExpense = (expense) => request('', { method: 'POST', body: expense });
export const updateExpense = (id, expense) => request(`/${id}`, { method: 'PUT', body: expense });
export const deleteExpense = (id) => request(`/${id}`, { method: 'DELETE' });
