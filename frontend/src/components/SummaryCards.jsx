import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useMemo } from 'react';
import { formatMoney } from '../utils/format.js';
import { guillochePaths } from '../utils/guilloche.js';

function describe({ income, expense, balance }) {
  if (!income && !expense) return 'Nothing recorded in this period yet.';
  if (balance < 0) return `You spent ${formatMoney(-balance)} more than came in.`;
  if (!expense) return 'Nothing spent so far.';
  return `You kept ${Math.floor((balance / income) * 100)}% of what came in.`;
}

function BalanceNote({ summary, breakdown, periodLabel }) {
  const paths = useMemo(
    () => guillochePaths(Object.fromEntries(breakdown.map((row) => [row.category, row.share]))),
    [breakdown],
  );
  const amount = formatMoney(summary.balance);

  return (
    <section className="note" aria-label="Balance">
      <svg className="note-pattern" viewBox="-102 -102 204 204" aria-hidden="true">
        {paths.map((path, index) => (
          <path key={index} d={path} />
        ))}
      </svg>
      <div className="note-top">
        <h2>Balance</h2>
        <span>{periodLabel}</span>
      </div>
      <p className={`note-amount ${amount.length > 13 ? 'long' : ''}`} data-testid="balance">
        {amount}
      </p>
      <p className="note-caption">{describe(summary)}</p>
      <p className="note-legend">The pattern is woven from your spending mix.</p>
    </section>
  );
}

function TotalCard({ label, amount, count, kind, before }) {
  const Icon = kind === 'income' ? ArrowDownLeft : ArrowUpRight;
  return (
    <section className="card total" aria-label={label}>
      <span className={`badge ${kind}`} aria-hidden="true">
        <Icon size={20} />
      </span>
      <div>
        <h2>{label}</h2>
        <p className="total-amount" data-testid={kind}>{formatMoney(amount)}</p>
        <p className="muted">{count === 1 ? '1 entry' : `${count} entries`}
          {before && `, ${formatMoney(before.amount)} in ${before.name}`}</p>
      </div>
    </section>
  );
}

export default function SummaryCards({ summary, breakdown, entries, periodLabel, previous }) {
  const incomeCount = entries.filter((entry) => entry.type === 'Income').length;
  const before = (amount) => previous && { name: previous.name, amount };
  return (
    <div className="summary">
      <BalanceNote summary={summary} breakdown={breakdown} periodLabel={periodLabel} />
      <TotalCard
        label="Total income"
        kind="income"
        amount={summary.income}
        count={incomeCount}
        before={before(previous?.income)}
      />
      <TotalCard
        label="Total expense"
        kind="expense"
        amount={summary.expense}
        count={entries.length - incomeCount}
        before={before(previous?.expense)}
      />
    </div>
  );
}
