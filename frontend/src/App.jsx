import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CashFlowChart from './components/CashFlowChart.jsx';
import CategoryBreakdown from './components/CategoryBreakdown.jsx';
import ConfirmDelete from './components/ConfirmDelete.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import FilterBar from './components/FilterBar.jsx';
import Header from './components/Header.jsx';
import { LoadError, Loading, NoEntries, NoMatches } from './components/Status.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import Toast from './components/Toast.jsx';
import { CATEGORIES, PERIODS } from './constants.js';
import { useExpenses } from './hooks/useExpenses.js';
import { useTheme } from './hooks/useTheme.js';
import { filterAndSort, inPeriod, spendingByCategory, summarize } from './utils/analytics.js';
import { downloadCsv } from './utils/csv.js';
import { formatMoney } from './utils/format.js';

const NO_FILTERS = { category: 'All', type: 'All', search: '' };

export default function App() {
  const { expenses, status, error, load, add, edit, remove } = useExpenses();
  const { theme, toggle } = useTheme();
  const [period, setPeriod] = useState('all');
  const [filters, setFilters] = useState({ ...NO_FILTERS, sort: 'newest' });
  const [dialog, setDialog] = useState(null); // { kind: 'form' | 'delete', expense }
  const [toast, setToast] = useState(null);
  const searchRef = useRef(null);

  // The period applies to the whole page. The other filters only affect the list.
  const periodEntries = useMemo(() => inPeriod(expenses, period), [expenses, period]);
  const summary = useMemo(() => summarize(periodEntries), [periodEntries]);
  const breakdown = useMemo(() => spendingByCategory(periodEntries), [periodEntries]);
  const visible = useMemo(() => filterAndSort(periodEntries, filters), [periodEntries, filters]);
  const counts = useMemo(() => {
    // Each chip shows how many entries it would list with the other filters on.
    const others = filterAndSort(periodEntries, { ...filters, category: 'All' });
    return Object.fromEntries([
      ['All', others.length],
      ...CATEGORIES.map((name) => [name, others.filter((e) => e.category === name).length]),
    ]);
  }, [periodEntries, filters]);

  const changeFilters = (change) => setFilters((current) => ({ ...current, ...change }));
  const clearFilters = () => {
    changeFilters(NO_FILTERS);
    setPeriod('all');
  };
  const isFiltered = Object.keys(NO_FILTERS).some((key) => filters[key] !== NO_FILTERS[key]);

  const notify = (message) => setToast({ id: Date.now(), message });
  const hideToast = useCallback(() => setToast(null), []);
  const closeDialog = () => setDialog(null);
  const openForm = (expense) => setDialog({ kind: 'form', expense });

  const save = async (values) => {
    if (dialog.expense) await edit(dialog.expense.id, values);
    else await add(values);
    closeDialog();
    notify(dialog.expense ? 'Changes saved' : `${values.type} added`);
  };

  const confirmDelete = async () => {
    await remove(dialog.expense.id);
    closeDialog();
    notify('Entry deleted');
  };

  // Shortcuts: N adds an entry, / jumps to search.
  useEffect(() => {
    const onKeyDown = (event) => {
      const isTyping = event.target.closest?.('input, select, textarea, dialog');
      if (isTyping || dialog || status !== 'ready') return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        openForm();
      } else if (event.key === '/' && searchRef.current) {
        event.preventDefault();
        searchRef.current.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, status]);

  const filteredNet = summarize(visible).balance;

  return (
    <>
      <Header theme={theme} onToggleTheme={toggle} onAdd={() => openForm()} />

      <main>
        {status === 'loading' && <Loading />}
        {status === 'error' && <LoadError message={error} onRetry={load} />}
        {status === 'ready' && expenses.length === 0 && <NoEntries onAdd={() => openForm()} />}

        {status === 'ready' && expenses.length > 0 && (
          <>
            <div className="periods" role="group" aria-label="Period">
              {PERIODS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={period === value}
                  onClick={() => setPeriod(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <SummaryCards
              summary={summary}
              breakdown={breakdown}
              entries={periodEntries}
              periodLabel={PERIODS.find(({ value }) => value === period).label}
            />

            <div className="insights">
              <CashFlowChart expenses={expenses} />
              <CategoryBreakdown
                breakdown={breakdown}
                activeCategory={filters.category}
                onSelect={(category) => changeFilters({ category })}
              />
            </div>

            <section className="card entries" aria-labelledby="entries-title">
              <div className="card-head">
                <h2 id="entries-title">Entries</h2>
                <span className="muted" role="status">
                  {visible.length} {isFiltered ? `of ${periodEntries.length}` : ''}
                  {' '}{visible.length === 1 && !isFiltered ? 'entry' : 'entries'}
                  {isFiltered && visible.length > 0 && `, net ${formatMoney(filteredNet)}`}
                </span>
              </div>
              <FilterBar
                filters={filters}
                onChange={changeFilters}
                counts={counts}
                onExport={() => downloadCsv(visible)}
                canExport={visible.length > 0}
                searchRef={searchRef}
              />
              {visible.length ? (
                <ExpenseList
                  entries={visible}
                  sort={filters.sort}
                  onEdit={openForm}
                  onDelete={(expense) => setDialog({ kind: 'delete', expense })}
                />
              ) : (
                <NoMatches onClear={clearFilters} />
              )}
            </section>
          </>
        )}
      </main>

      {dialog?.kind === 'form' && (
        <ExpenseForm expense={dialog.expense} onSave={save} onClose={closeDialog} />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDelete expense={dialog.expense} onConfirm={confirmDelete} onClose={closeDialog} />
      )}
      <Toast toast={toast} onDone={hideToast} />
    </>
  );
}
