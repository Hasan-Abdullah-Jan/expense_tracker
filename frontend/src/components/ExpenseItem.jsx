import { Pencil, Trash2 } from 'lucide-react';
import { CATEGORY_ICONS } from '../constants.js';
import { formatDate, formatMoney, parseDate } from '../utils/format.js';

export default function ExpenseItem({ expense, onEdit, onDelete }) {
  const Icon = CATEGORY_ICONS[expense.category];
  const date = parseDate(expense.date);
  const isIncome = expense.type === 'Income';

  return (
    <li className="entry">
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
