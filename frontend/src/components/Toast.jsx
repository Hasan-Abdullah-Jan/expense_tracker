import { CircleCheck } from 'lucide-react';
import { useEffect } from 'react';

export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDone, 3500);
    return () => clearTimeout(timer);
  }, [toast, onDone]);

  return (
    <div className="toast-region" role="status">
      {toast && (
        <p className="toast" key={toast.id}>
          <CircleCheck size={18} aria-hidden="true" />
          {toast.message}
        </p>
      )}
    </div>
  );
}
