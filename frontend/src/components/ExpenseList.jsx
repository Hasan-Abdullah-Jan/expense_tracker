import { groupByMonth } from '../utils/analytics.js';
import { formatMoney, formatMonth } from '../utils/format.js';
import ExpenseItem from './ExpenseItem.jsx';

export default function ExpenseList({ entries, sort, freshId, onEdit, onRepeat, onDelete }) {
  // Month headings only make sense while the list is in date order.
  const byDate = sort === 'newest' || sort === 'oldest';
  const groups = byDate ? groupByMonth(entries) : [{ key: 'all', items: entries }];

  return (
    <div className="ledger">
      {groups.map(({ key, items, balance }) => (
        <section key={key} aria-label={byDate ? formatMonth(key) : 'Entries by amount'}>
          {byDate && (
            <div className="ledger-month">
              <h3>{formatMonth(key)}</h3>
              <span>
                Net {balance > 0 ? '+' : ''}{formatMoney(balance)}
              </span>
            </div>
          )}
          <ul>
            {items.map((expense) => (
              <ExpenseItem
                key={expense.id}
                expense={expense}
                isFresh={expense.id === freshId}
                onEdit={onEdit}
                onRepeat={onRepeat}
                onDelete={onDelete}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
