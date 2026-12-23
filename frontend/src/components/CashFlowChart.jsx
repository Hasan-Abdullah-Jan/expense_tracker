import { useMemo, useState } from 'react';
import { axisTicks, monthlyFlow } from '../utils/analytics.js';
import { formatCompact, formatMoney, formatMonth } from '../utils/format.js';

export default function CashFlowChart({ expenses, focusedMonth, onSelectMonth }) {
  const [active, setActive] = useState(null);
  const months = useMemo(() => monthlyFlow(expenses), [expenses]);
  const ticks = axisTicks(Math.max(...months.flatMap((month) => [month.income, month.expense])));
  const top = ticks.at(-1) || 1;
  const height = (value) => `${(value / top) * 100}%`;

  return (
    <section className="card chart-card" aria-labelledby="flow-title">
      <div className="card-head">
        <div>
          <h2 id="flow-title">Last 6 months</h2>
          <p className="muted">Pick a month to see only that month</p>
        </div>
        <ul className="legend">
          <li><i className="swatch income" />Income</li>
          <li><i className="swatch expense" />Expense</li>
        </ul>
      </div>

      <div className="chart" onMouseLeave={() => setActive(null)}>
        <div className="chart-grid" aria-hidden="true">
          {ticks.map((tick) => (
            <div key={tick} style={{ bottom: height(tick) }}>
              <span>{formatCompact(tick)}</span>
            </div>
          ))}
        </div>
        <div className="chart-columns">
          {months.map((month) => (
            <button
              key={month.key}
              type="button"
              className={`chart-column ${focusedMonth && focusedMonth !== month.key ? 'faded' : ''}`}
              aria-pressed={focusedMonth === month.key}
              aria-label={`${formatMonth(month.key)}: income ${formatMoney(month.income)}, expense ${formatMoney(month.expense)}`}
              onMouseEnter={() => setActive(month.key)}
              onFocus={() => setActive(month.key)}
              onBlur={() => setActive(null)}
              onClick={() => onSelectMonth(month.key)}
            >
              <span className="bar income" style={{ height: height(month.income) }} />
              <span className="bar expense" style={{ height: height(month.expense) }} />
              <span className="chart-label">{formatMonth(month.key, 'short').split(' ')[0]}</span>
              {active === month.key && (
                <span className="tooltip" aria-hidden="true">
                  <strong>{formatMonth(month.key)}</strong>
                  <span><i className="swatch income" />{formatMoney(month.income)}</span>
                  <span><i className="swatch expense" />{formatMoney(month.expense)}</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
