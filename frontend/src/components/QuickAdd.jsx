import { CornerDownLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_ICONS } from '../constants.js';
import { formatDate, formatMoney, toDateString } from '../utils/format.js';
import { parseQuickAdd } from '../utils/quickAdd.js';
import { validateForm } from '../utils/rules.js';

/** One line of plain text becomes an entry. The preview shows how it was understood. */
export default function QuickAdd({ history, onSave, onOpenForm }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const draft = useMemo(() => (text.trim() ? parseQuickAdd(text, history) : null), [text, history]);
  const Icon = draft && CATEGORY_ICONS[draft.category];

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (!draft) {
      setError('Write what it was and how much, like "chai 450".');
      return;
    }
    const { values, errors } = validateForm(draft);
    if (errors) {
      setError(errors.title ? 'What was it for? Add a word or two.' : `${Object.values(errors)[0]}.`);
      return;
    }
    setSaving(true);
    try {
      await onSave(values);
      setText('');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card quick" onSubmit={submit} noValidate>
      <div className="quick-row">
        <input
          type="text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError('');
          }}
          placeholder="chai 450 yesterday"
          aria-label="Quick add"
          aria-describedby="quick-help"
          aria-invalid={Boolean(error)}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={160}
        />
        <button type="submit" className="button primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
          <CornerDownLeft size={17} aria-hidden="true" />
        </button>
      </div>
      <div className="quick-help" id="quick-help" aria-live="polite">
        {error && <p className="quick-error">{error}</p>}
        {!error && !draft && (
          <p className="muted">Type it the way you would say it. Use + for income, like &ldquo;design project +18000&rdquo;.</p>
        )}
        {!error && draft && (
          <>
            <p className="quick-preview">
              <Icon size={17} aria-hidden="true" />
              <strong>{draft.title || 'Untitled'}</strong>
              <span>{draft.category}</span>
              <span>{draft.date === toDateString() ? 'Today' : formatDate(draft.date)}</span>
              <span className={draft.type === 'Income' ? 'income' : ''}>
                {draft.amount
                  ? `${draft.type === 'Income' ? '+' : '−'}${formatMoney(Number(draft.amount))}`
                  : 'add an amount'}
              </span>
            </p>
            <button type="button" className="text-button" onClick={() => { onOpenForm(draft); setText(''); }}>
              Change details
            </button>
          </>
        )}
      </div>
    </form>
  );
}
