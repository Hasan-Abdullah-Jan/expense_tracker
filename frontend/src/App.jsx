import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CashFlowChart from './components/CashFlowChart.jsx';
import CategoryBreakdown from './components/CategoryBreakdown.jsx';
import ConfirmDelete from './components/ConfirmDelete.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import FilterBar from './components/FilterBar.jsx';
import Header from './components/Header.jsx';
import QuickAdd from './components/QuickAdd.jsx';
import { LoadError, Loading, NoEntries, NoMatches } from './components/Status.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import Toast from './components/Toast.jsx';
import { CATEGORIES, PERIODS } from './constants.js';
import { useExpenses } from './hooks/useExpenses.js';
import { useTheme } from './hooks/useTheme.js';
import { useView } from './hooks/useView.js';
import {
  filterAndSort, inPeriod, monthBefore, monthOf, spendingByCategory, summarize,
} from './utils/analytics.js';
import { downloadCsv } from './utils/csv.js';
import { formatMoney, formatMonth, toDateString } from './utils/format.js';

export default function App() {
  const { expenses, status, error, load, add, edit, remove } = useExpenses();
  const { theme, toggle } = useTheme();
  const { view, change, reset } = useView();
  const [dialog, setDialog] = useState(null); // { kind: 'form' | 'delete', expense, draft }
  const [toast, setToast] = useState(null);
  const [freshId, setFreshId] = useState(null); // the entry to highlight after a save
  const searchRef = useRef(null);

  // The period applies to the whole page. The other filters only affect the list.
  const { period } = view;
  const periodEntries = useMemo(() => inPeriod(expenses, period), [expenses, period]);
  const summary = useMemo(() => summarize(periodEntries), [periodEntries]);
  const breakdown = useMemo(() => spendingByCategory(periodEntries), [periodEntries]);
  const visible = useMemo(() => filterAndSort(periodEntries, view), [periodEntries, view]);
  const counts = useMemo(() => {
    // Each chip shows how many entries it would list with the other filters on.
    const others = filterAndSort(periodEntries, { ...view, category: 'All' });
    return Object.fromEntries([
      ['All', others.length],
      ...CATEGORIES.map((name) => [name, others.filter((e) => e.category === name).length]),
    ]);
  }, [periodEntries, view]);

  const month = monthOf(period);
  const previous = useMemo(() => {
    if (!month) return null;
    const key = monthBefore(month);
    return { name: formatMonth(key).split(' ')[0], ...summarize(inPeriod(expenses, key)) };
  }, [expenses, month]);

  const namedPeriod = PERIODS.find(({ value }) => value === period);
  const periodLabel = namedPeriod?.label ?? formatMonth(period);
  const isFiltered = view.category !== 'All' || view.type !== 'All' || view.search !== '';

  const notify = (message, extra) => setToast({ id: Date.now(), message, ...extra });
  const hideToast = useCallback(() => setToast(null), []);
  const closeDialog = () => setDialog(null);
  const openForm = (options) => setDialog({ kind: 'form', ...options });

  const addEntry = async (values, message = `${values.type} added`) => {
    const created = await add(values);
    setFreshId(created.id);
    notify(message);
  };

  const save = async (values) => {
    if (dialog.expense) {
      await edit(dialog.expense.id, values);
      setFreshId(dialog.expense.id);
      notify('Changes saved');
    } else {
      await addEntry(values);
    }
    closeDialog();
  };

  const confirmDelete = async () => {
    const { id, title, amount, category, date, type } = dialog.expense;
    await remove(id);
    closeDialog();
    notify('Entry deleted', {
      action: 'Undo',
      onAction: () => {
        hideToast();
        addEntry({ title, amount, category, date, type }, 'Entry restored').catch((undoError) =>
          notify(`Not restored. ${undoError.message}`, { failed: true }),
        );
      },
    });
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

  return (
    <>
      <Header theme={theme} onToggleTheme={toggle} onAdd={() => openForm()} />

      <main>
        {status === 'loading' && <Loading />}
        {status === 'error' && <LoadError message={error} onRetry={load} />}

        {status === 'ready' && (
          <QuickAdd history={expenses} onSave={addEntry} onOpenForm={(draft) => openForm({ draft })} />
        )}
        {status === 'ready' && expenses.length === 0 && <NoEntries onAdd={() => openForm()} />}

        {status === 'ready' && expenses.length > 0 && (
          <>
            <div className="periods" role="group" aria-label="Period">
              {PERIODS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={period === value}
                  onClick={() => change({ period: value })}
                >
                  {label}
                </button>
              ))}
              {!namedPeriod && (
                <button
                  type="button"
                  aria-pressed="true"
                  aria-label={`Stop showing only ${periodLabel}`}
                  onClick={() => change({ period: 'all' })}
                >
                  {periodLabel}
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>

            <SummaryCards
              summary={summary}
              breakdown={breakdown}
              entries={periodEntries}
              periodLabel={periodLabel}
              previous={previous}
            />

            <div className="insights">
              <CashFlowChart
                expenses={expenses}
                focusedMonth={month}
                onSelectMonth={(key) => change({ period: key === month ? 'all' : key })}
              />
              <CategoryBreakdown
                breakdown={breakdown}
                activeCategory={view.category}
                onSelect={(category) => change({ category })}
              />
            </div>

            <section className="card entries" aria-labelledby="entries-title">
              <div className="card-head">
                <h2 id="entries-title">Entries</h2>
                <span className="muted" role="status">
                  {visible.length} {isFiltered ? `of ${periodEntries.length}` : ''}
                  {' '}{visible.length === 1 && !isFiltered ? 'entry' : 'entries'}
                  {isFiltered && visible.length > 0 && `, net ${formatMoney(summarize(visible).balance)}`}
                </span>
              </div>
              <FilterBar
                filters={view}
                onChange={change}
                counts={counts}
                onExport={() => downloadCsv(visible)}
                canExport={visible.length > 0}
                searchRef={searchRef}
              />
              {visible.length ? (
                <ExpenseList
                  entries={visible}
                  sort={view.sort}
                  freshId={freshId}
                  onEdit={(expense) => openForm({ expense })}
                  onRepeat={(expense) => openForm({ draft: { ...expense, date: toDateString() } })}
                  onDelete={(expense) => setDialog({ kind: 'delete', expense })}
                />
              ) : (
                <NoMatches onClear={reset} />
              )}
            </section>
          </>
        )}
      </main>

      {dialog?.kind === 'form' && (
        <ExpenseForm
          expense={dialog.expense}
          draft={dialog.draft}
          history={expenses}
          onSave={save}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDelete expense={dialog.expense} onConfirm={confirmDelete} onClose={closeDialog} />
      )}
      <Toast toast={toast} onDone={hideToast} />
    </>
  );
}
