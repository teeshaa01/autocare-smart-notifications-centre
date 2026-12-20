import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const ICON_MAP = {
  success: { icon: CheckCircle2, color: '#10b981' },
  error: { icon: XCircle, color: '#ef4444' },
  warning: { icon: AlertTriangle, color: '#f59e0b' },
  info: { icon: Info, color: '#60a5fa' },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => {
        const entry = ICON_MAP[toast.type] || ICON_MAP.info;
        const Icon = entry.icon;
        return (
          <div key={toast.id} className={`toast ${toast.type}`} role="status">
            <Icon size={18} color={entry.color} style={{ flexShrink: 0, marginTop: 1 }} />
            <div className="toast-body">
              {toast.title && <div className="toast-title">{toast.title}</div>}
              {toast.message && <div className="toast-msg">{toast.message}</div>}
            </div>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
