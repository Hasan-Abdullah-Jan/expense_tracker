import { useState } from 'react';
import { formatDate, formatMoney } from '../utils/format.js';
import Modal from './Modal.jsx';

export default function ConfirmDelete({ expense, onConfirm, onClose }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setDeleting(true);
    setError('');
    try {
      await onConfirm();
    } catch (deleteError) {
      setError(deleteError.message);
      setDeleting(false);
    }
  };

  return (
    <Modal title="Delete this entry?" onClose={onClose} busy={deleting}>
      <p className="confirm-text">
        <strong>{expense.title}</strong>, {formatMoney(expense.amount)} on {formatDate(expense.date)}.
        This cannot be undone.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="button" onClick={onClose} disabled={deleting} autoFocus>
          Keep it
        </button>
        <button type="button" className="button destructive" onClick={confirm} disabled={deleting}>
          {deleting ? 'Deleting...' : 'Delete entry'}
        </button>
      </div>
    </Modal>
  );
}
