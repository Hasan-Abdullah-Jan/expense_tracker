import { CircleAlert, CircleCheck } from 'lucide-react';
import { useEffect } from 'react';

export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDone, toast.action ? 7000 : 3500);
    return () => clearTimeout(timer);
  }, [toast, onDone]);

  return (
    <div className="toast-region" role="status">
      {toast && (
        <p className="toast" key={toast.id}>
          {toast.failed ? <CircleAlert size={18} aria-hidden="true" /> : <CircleCheck size={18} aria-hidden="true" />}
          {toast.message}
          {toast.action && <button type="button" onClick={toast.onAction}>{toast.action}</button>}
        </p>
      )}
    </div>
  );
}
