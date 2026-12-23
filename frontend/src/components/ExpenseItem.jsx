import { Pencil, Repeat2, Trash2 } from 'lucide-react';
import { CATEGORY_ICONS } from '../constants.js';
import { formatDate, formatMoney, parseDate } from '../utils/format.js';

export default function ExpenseItem({ expense, isFresh, onEdit, onRepeat, onDelete }) {
  const Icon = CATEGORY_ICONS[expense.category];
  const date = parseDate(expense.date);
  const isIncome = expense.type === 'Income';

  return (
    <li className={`entry ${isFresh ? 'fresh' : ''}`}>
      <time dateTime={expense.date} title={formatDate(expense.date)}>
        <strong>{date.getDate()}</strong>
        <span>{date.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
      </time>
      <span className="entry-icon" aria-hidden="true"><Icon size={19} /></span>
      <div className="entry-text">
        <p className="entry-title">{expense.title}</p>
        <p className="muted">{expense.category} · {expense.type}</p>
      </div>
      <p className={`entry-amount ${isIncome ? 'income' : ''}`}>
        {isIncome ? '+' : '−'}{formatMoney(expense.amount)}
      </p>
      <div className="entry-actions">
        <button type="button" className="icon-button repeat" onClick={() => onRepeat(expense)} aria-label={`Add ${expense.title} again`} title="Add again today">
          <Repeat2 size={18} />
        </button>
        <button type="button" className="icon-button" onClick={() => onEdit(expense)} aria-label={`Edit ${expense.title}`}>
          <Pencil size={17} />
        </button>
        <button type="button" className="icon-button danger" onClick={() => onDelete(expense)} aria-label={`Delete ${expense.title}`}>
          <Trash2 size={17} />
        </button>
      </div>
    </li>
  );
}
