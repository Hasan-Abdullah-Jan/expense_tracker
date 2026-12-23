import { CATEGORY_ICONS } from '../constants.js';
import { formatMoney } from '../utils/format.js';

/** Each row is also a shortcut that filters the list below by that category. */
export default function CategoryBreakdown({ breakdown, activeCategory, onSelect }) {
  const max = Math.max(...breakdown.map((row) => row.share));

  return (
    <section className="card" aria-labelledby="spend-title">
      <div className="card-head">
        <h2 id="spend-title">Where it went</h2>
        <span className="muted">Tap to filter</span>
      </div>
      {max === 0 ? (
        <p className="muted breakdown-empty">No spending in this period.</p>
      ) : (
        <ul className="breakdown">
          {breakdown.map(({ category, amount, share }) => {
            const Icon = CATEGORY_ICONS[category];
            const isActive = activeCategory === category;
            return (
              <li key={category}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelect(isActive ? 'All' : category)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className="breakdown-name">{category}</span>
                  <span className="breakdown-amount">{formatMoney(amount)}</span>
                  <span className="breakdown-track">
                    <span style={{ width: `${(share / max) * 100}%` }} />
                  </span>
                  <span className="breakdown-share">{Math.round(share * 100)}%</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
