import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/expenses.js';

/** Holds the list of entries and keeps it in step with the API. */
export function useExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      setExpenses(await api.fetchExpenses());
      setStatus('ready');
    } catch (loadError) {
      setError(loadError.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // The list only changes after the server confirms, so the screen never shows
  // something that was not saved.
  const add = useCallback(async (values) => {
    const created = await api.createExpense(values);
    setExpenses((current) => [created, ...current]);
    return created;
  }, []);

  const edit = useCallback(async (id, values) => {
    const updated = await api.updateExpense(id, values);
    setExpenses((current) => current.map((entry) => (entry.id === id ? updated : entry)));
  }, []);

  const remove = useCallback(async (id) => {
    try {
      await api.deleteExpense(id);
    } catch (removeError) {
      // Already deleted somewhere else: the result is what the user wanted.
      if (removeError.status !== 404) throw removeError;
    }
    setExpenses((current) => current.filter((entry) => entry.id !== id));
  }, []);

  return { expenses, status, error, load, add, edit, remove };
}
