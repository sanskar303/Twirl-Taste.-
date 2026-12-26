"use client";

import { CheckCircle2, AlertTriangle, Info, X, XCircle } from "lucide-react";
import { usePos } from "@/context/PosContext";

export function ToastContainer() {
  const { toasts, dismissToast } = usePos();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-md flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      {toasts.map((toast) => {
        const styles = {
          success: {
            wrapper:
              "border-emerald-300 bg-emerald-950/95 text-emerald-50 shadow-emerald-950/25",
            icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />,
            desc: "text-emerald-200",
          },
          error: {
            wrapper:
              "border-rose-300 bg-rose-950/95 text-rose-50 shadow-rose-950/25",
            icon: <XCircle className="h-5 w-5 shrink-0 text-rose-400" />,
            desc: "text-rose-200",
          },
          warning: {
            wrapper:
              "border-amber-300 bg-slate-900/95 text-amber-50 shadow-slate-900/25",
            icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />,
            desc: "text-amber-200",
          },
          info: {
            wrapper:
              "border-slate-700 bg-slate-900/95 text-slate-50 shadow-slate-900/25",
            icon: <Info className="h-5 w-5 shrink-0 text-indigo-400" />,
            desc: "text-slate-300",
          },
        }[toast.variant];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3.5 shadow-xl backdrop-blur-md transition-all ${styles.wrapper}`}
          >
            <div className="mt-0.5">{styles.icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className={`mt-0.5 text-xs leading-relaxed ${styles.desc}`}>
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
