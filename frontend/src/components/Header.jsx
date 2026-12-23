import { Moon, Plus, Sun } from 'lucide-react';

export default function Header({ theme, onToggleTheme, onAdd }) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="brand">
          <img src="/favicon.svg" alt="" width="34" height="34" />
          <div>
            <h1>Hisaab</h1>
            <p>Personal expense tracker</p>
          </div>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="icon-button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button type="button" className="button primary" onClick={onAdd} title="Shortcut: N">
            <Plus size={18} aria-hidden="true" />
            Add entry
          </button>
        </div>
      </div>
    </header>
  );
}
