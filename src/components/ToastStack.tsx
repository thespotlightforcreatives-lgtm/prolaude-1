import { X } from 'lucide-react';
import type { ToastNotice } from '../types';

interface ToastStackProps {
  toasts: ToastNotice[];
  onDismiss: (id: number) => void;
}

const TONE_CLASSES: Record<ToastNotice['tone'], string> = {
  cyan: 'border-cyan-500/45 text-cyan-800 dark:text-cyan-200',
  gold: 'border-amber-500/45 text-amber-800 dark:text-amber-200',
  emerald: 'border-emerald-500/45 text-emerald-800 dark:text-emerald-200',
  crimson: 'border-rose-500/45 text-rose-800 dark:text-rose-200',
};

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl bg-surface-elevated border px-4 py-3 text-sm shadow-lg transition-all duration-200 ${TONE_CLASSES[toast.tone]}`}
        >
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white min-w-[28px] min-h-[28px] flex items-center justify-center rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
