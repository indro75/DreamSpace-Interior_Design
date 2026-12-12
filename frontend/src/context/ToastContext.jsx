import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastContext } from './useToast';

const TONE_STYLES = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-[#899582]',
    border: 'border-[#899582]/40',
  },
  error: {
    icon: AlertCircle,
    iconColor: 'text-[#C86B56]',
    border: 'border-[#C86B56]/40',
  },
  info: {
    icon: Info,
    iconColor: 'text-[#B78362]',
    border: 'border-[#B78362]/40',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, options = {}) => {
      const { type = 'info', duration = 3600 } =
        typeof options === 'string' ? { type: options } : options;
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const tone = TONE_STYLES[toast.type] || TONE_STYLES.info;
            const Icon = tone.icon;
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#252924] text-[#FCFBF8] border ${tone.border} shadow-lg text-xs leading-relaxed`}
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${tone.iconColor}`} />
                <span className="flex-1">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="text-[#A8ABA3] hover:text-[#FCFBF8] transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
