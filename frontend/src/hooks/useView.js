import { useCallback, useEffect, useState } from 'react';
import { CATEGORIES, PERIODS, SORTS, TYPES } from '../constants.js';

const DEFAULTS = { period: 'all', category: 'All', type: 'All', search: '', sort: 'newest' };

const isAllowed = {
  period: (value) => PERIODS.some((period) => period.value === value) || /^\d{4}-(0[1-9]|1[0-2])$/.test(value),
  category: (value) => CATEGORIES.includes(value),
  type: (value) => TYPES.includes(value),
  search: () => true,
  sort: (value) => SORTS.some((sort) => sort.value === value),
};

function readAddress() {
  const params = new URLSearchParams(window.location.search);
  const view = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    const value = params.get(key);
    if (value && isAllowed[key](value)) view[key] = value;
  }
  return view;
}

/** Period, filters and sorting. Kept in the address so a refresh or a shared link shows the same view. */
export function useView() {
  const [view, setView] = useState(readAddress);

  useEffect(() => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(view)) {
      if (value !== DEFAULTS[key]) params.set(key, value);
    }
    const search = params.size ? `?${params}` : '';
    window.history.replaceState(null, '', `${window.location.pathname}${search}`);
  }, [view]);

  const change = useCallback((changes) => setView((current) => ({ ...current, ...changes })), []);
  const reset = useCallback(() => setView((current) => ({ ...DEFAULTS, sort: current.sort })), []);

  return { view, change, reset };
}
