import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface ToastItem {
  id: number;
  message: string;
  tone: 'error' | 'success';
}

type Listener = (toast: ToastItem) => void;
const listeners = new Set<Listener>();
let nextId = 1;

export function showToast(message: string, tone: 'error' | 'success' = 'error') {
  const item: ToastItem = { id: nextId++, message, tone };
  listeners.forEach((fn) => fn(item));
}

export function ToastHost() {
  const [toast, setToast] = useState<ToastItem | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const onToast: Listener = (item) => {
      setToast(item);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setToast(null), 3200);
    };
    listeners.add(onToast);
    return () => {
      listeners.delete(onToast);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className={[
            'fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-[340px] w-[calc(100%-32px)] rounded-full px-5 py-3 text-center text-sm font-ui font-bold text-white shadow-[0_14px_30px_rgba(52,67,51,0.28)]',
            toast.tone === 'error' ? 'bg-miss' : 'bg-olive',
          ].join(' ')}
        >
          {toast.message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
