import { Download, Search, X } from 'lucide-react';
import { CATEGORIES, CATEGORY_ICONS, SORTS } from '../constants.js';

export default function FilterBar({ filters, onChange, counts, onExport, canExport, searchRef }) {
  return (
    <div className="filters">
      <div className="filters-row">
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={searchRef}
            type="text"
            value={filters.search}
            onChange={(event) => onChange({ search: event.target.value })}
            placeholder="Search by title"
            aria-label="Search by title"
          />
          {filters.search && (
            <button type="button" onClick={() => onChange({ search: '' })} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </label>
        <select
          value={filters.type}
          onChange={(event) => onChange({ type: event.target.value })}
          aria-label="Filter by type"
        >
          <option value="All">Income and expense</option>
          <option value="Income">Income only</option>
          <option value="Expense">Expense only</option>
        </select>
        <select
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value })}
          aria-label="Sort entries"
        >
          {SORTS.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button type="button" className="button" onClick={onExport} disabled={!canExport}>
          <Download size={17} aria-hidden="true" />
          Export CSV
        </button>
      </div>

      <div className="chips" role="group" aria-label="Filter by category">
        {['All', ...CATEGORIES].map((category) => {
          const Icon = CATEGORY_ICONS[category];
          return (
            <button
              key={category}
              type="button"
              className="chip"
              aria-pressed={filters.category === category}
              onClick={() => onChange({ category })}
            >
              {Icon && <Icon size={16} aria-hidden="true" />}
              {category}
              <span className="chip-count">{counts[category]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
