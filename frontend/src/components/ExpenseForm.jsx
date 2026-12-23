import { useRef, useState } from 'react';
import { CATEGORIES, CATEGORY_ICONS, TYPES } from '../constants.js';
import { toDateString } from '../utils/format.js';
import { guessCategory, suggestTitles } from '../utils/quickAdd.js';
import { TITLE_MAX, validateForm } from '../utils/rules.js';
import Modal from './Modal.jsx';

const emptyForm = () => ({ title: '', amount: '', category: '', date: toDateString(), type: 'Expense' });

const toForm = ({ title, amount, category, date, type }) => ({
  title, amount: String(amount), category, date, type,
});

function FieldError({ id, message }) {
  return message ? <p className="field-error" id={id} role="alert">{message}</p> : null;
}

const dayOffset = (days) => {
  const today = new Date();
  return toDateString(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days));
};
const QUICK_DATES = [['Today', 0], ['Yesterday', 1]];

/** Edits `expense` when one is given. Otherwise adds a new entry, starting from `draft` if there is one. */
export default function ExpenseForm({ expense, draft, history, onSave, onClose }) {
  const [form, setForm] = useState(() => (expense || draft ? toForm(expense ?? draft) : emptyForm()));
  // Once the user picks a category, the guess must not overwrite it.
  const [categoryChosen, setCategoryChosen] = useState(Boolean(expense || draft));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  const set = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, form: undefined }));
  };

  const setTitle = (title) => {
    set('title', title);
    if (!categoryChosen) set('category', guessCategory(title, history) ?? '');
  };

  const applyPast = (past) => {
    setForm((current) => ({ ...current, title: past.title, category: past.category, type: past.type }));
    setErrors({});
    setCategoryChosen(true);
  };
  const suggestions = expense ? [] : suggestTitles(form.title, history);

  const focusFirst = (found) => {
    const first = ['type', 'amount', 'title', 'category', 'date'].find((field) => found[field]);
    if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const result = validateForm(form);
    if (result.errors) {
      setErrors(result.errors);
      focusFirst(result.errors);
      return;
    }

    setSaving(true);
    try {
      await onSave(result.values);
    } catch (error) {
      const hasFieldErrors = Object.keys(error.fields ?? {}).length > 0;
      setErrors(hasFieldErrors ? error.fields : { form: error.message });
      setSaving(false);
    }
  };

  const describe = (field) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  });

  return (
    <Modal title={expense ? 'Edit entry' : 'Add entry'} onClose={onClose} busy={saving}>
      <form ref={formRef} className="form" onSubmit={submit} noValidate>
        <fieldset className="segmented">
          <legend className="sr-only">Type</legend>
          {TYPES.map((type) => (
            <label key={type} className={type.toLowerCase()}>
              <input
                type="radio"
                name="type"
                value={type}
                checked={form.type === type}
                onChange={() => set('type', type)}
              />
              {type}
            </label>
          ))}
        </fieldset>
        <FieldError id="type-error" message={errors.type} />

        <div className="field">
          <label htmlFor="amount">Amount</label>
          <div className="amount-input">
            <span aria-hidden="true">Rs</span>
            <input
              id="amount"
              name="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              autoFocus
              value={form.amount}
              onChange={(event) => set('amount', event.target.value)}
              {...describe('amount')}
            />
          </div>
          <FieldError id="amount-error" message={errors.amount} />
        </div>

        <div className="field">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            name="title"
            autoComplete="off"
            maxLength={TITLE_MAX}
            placeholder={form.type === 'Income' ? 'Salary, allowance, refund' : 'Groceries, petrol, rent'}
            value={form.title}
            onChange={(event) => setTitle(event.target.value)}
            {...describe('title')}
          />
          <FieldError id="title-error" message={errors.title} />
          {suggestions.length > 0 && (
            <div className="hints" role="group" aria-label="Used before">
              {suggestions.map((past) => (
                <button key={past.id} type="button" onClick={() => applyPast(past)}>{past.title}</button>
              ))}
            </div>
          )}
        </div>

        <fieldset className="field">
          <legend>Category</legend>
          <div className="category-options">
            {CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category];
              return (
                <label key={category}>
                  <input
                    type="radio"
                    name="category"
                    value={category}
                    checked={form.category === category}
                    onChange={() => {
                      set('category', category);
                      setCategoryChosen(true);
                    }}
                    {...describe('category')}
                  />
                  <Icon size={20} aria-hidden="true" />
                  {category}
                </label>
              );
            })}
          </div>
          <FieldError id="category-error" message={errors.category} />
        </fieldset>

        <div className="field">
          <label htmlFor="date">Date</label>
          <div className="date-row">
            <input
              id="date"
              name="date"
              type="date"
              min="1970-01-01"
              max="2100-12-31"
              value={form.date}
              onChange={(event) => set('date', event.target.value)}
              {...describe('date')}
            />
            {QUICK_DATES.map(([label, days]) => (
              <button
                key={label}
                type="button"
                aria-pressed={form.date === dayOffset(days)}
                onClick={() => set('date', dayOffset(days))}
              >
                {label}
              </button>
            ))}
          </div>
          <FieldError id="date-error" message={errors.date} />
        </div>

        {errors.form && <p className="form-error" role="alert">{errors.form}</p>}

        <div className="modal-actions">
          <button type="button" className="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="button primary" disabled={saving}>
            {saving ? 'Saving...' : expense ? 'Save changes' : 'Add entry'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
