import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useVexora } from '../context/VexoraContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useVexora();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'critical' ? (
            <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" />
          ) : toast.variant === 'warning' ? (
            <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0" />
          ) : toast.variant === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0" />
          ) : (
            <Info className="h-5 w-5 text-cyan-300 shrink-0" />
          );

        const border =
          toast.variant === 'critical'
            ? 'border-rose-500/40 shadow-[0_0_24px_-6px_rgba(244,63,94,0.45)]'
            : toast.variant === 'warning'
              ? 'border-amber-400/40'
              : toast.variant === 'success'
                ? 'border-emerald-400/40'
                : 'border-cyan-400/35';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto vx-glass ${border} rounded-xl p-3.5 flex items-start gap-3 vx-page-enter`}
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-white transition-colors p-0.5 rounded"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
