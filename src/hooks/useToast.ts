import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4800);
  }, []);

  const renderIcon = (variant: ToastVariant) => {
    if (variant === 'success') {
      return React.createElement(CheckCircle2, { className: 'h-5 w-5 text-emerald-600 shrink-0' });
    }
    if (variant === 'error') {
      return React.createElement(AlertCircle, { className: 'h-5 w-5 text-rose-600 shrink-0' });
    }
    return React.createElement(Info, { className: 'h-5 w-5 text-blue-600 shrink-0' });
  };

  const container = React.createElement(
    'div',
    {
      className:
        'fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-[calc(100vw-2.5rem)] pointer-events-none',
      role: 'region',
      'aria-label': 'Notifications',
    },
    toasts.map((toast) =>
      React.createElement(
        'div',
        {
          key: toast.id,
          role: 'status',
          className: `pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3.5 shadow-lg transition-all ${
            toast.variant === 'error'
              ? 'border-rose-200'
              : toast.variant === 'success'
              ? 'border-emerald-200'
              : 'border-slate-200'
          }`,
        },
        renderIcon(toast.variant),
        React.createElement(
          'p',
          { className: 'text-sm font-medium text-slate-800 flex-1 leading-snug' },
          toast.message
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            onClick: () => dismiss(toast.id),
            'aria-label': 'Dismiss notification',
            className: 'text-slate-400 hover:text-slate-600 p-0.5 rounded-md',
          },
          React.createElement(X, { className: 'h-4 w-4' })
        )
      )
    )
  );

  return React.createElement(
    ToastContext.Provider,
    { value: { showToast } },
    children,
    container
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
