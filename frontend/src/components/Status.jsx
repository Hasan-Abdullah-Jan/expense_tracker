import { CloudOff, NotebookPen, Search } from 'lucide-react';

export function Loading() {
  return (
    <div className="loading">
      <p role="status"><span className="spinner" aria-hidden="true" />Loading...</p>
      <div className="summary" aria-hidden="true">
        <div className="skeleton tall" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
      <div className="skeleton list" aria-hidden="true" />
    </div>
  );
}

function Panel({ icon: Icon, title, children, action, onAction, role }) {
  return (
    <div className="panel" role={role}>
      <Icon size={34} strokeWidth={1.6} aria-hidden="true" />
      <h2>{title}</h2>
      <p>{children}</p>
      {action && <button type="button" className="button primary" onClick={onAction}>{action}</button>}
    </div>
  );
}

export const LoadError = ({ message, onRetry }) => (
  <Panel icon={CloudOff} title="Your entries did not load" action="Try again" onAction={onRetry} role="alert">
    {message}
  </Panel>
);

export const NoEntries = ({ onAdd }) => (
  <Panel icon={NotebookPen} title="Start your hisaab" action="Add your first entry" onAction={onAdd}>
    Record something you earned or spent, and your balance will appear here.
  </Panel>
);

export const NoMatches = ({ onClear }) => (
  <Panel icon={Search} title="No entries match" action="Clear filters" onAction={onClear}>
    Try another category, period or search.
  </Panel>
);
