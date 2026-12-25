import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Logo } from './Logo';

let hasShownSplash = false;

export function AppSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !hasShownSplash && !prefersReducedMotion);

  useEffect(() => {
    if (!visible) return;
    hasShownSplash = true;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible || prefersReducedMotion) {
    return null;
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={{ duration: 1.5, times: [0, 0.78, 1], ease: 'easeOut' }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-sage text-forest px-6 pointer-events-none"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="flex flex-col items-center text-center"
      >
        <Logo kind="full" size={140} />
        <div className="mt-4 font-ui font-extrabold tracking-[0.18em] uppercase text-[26px] text-forest">
          LOCKED IN
        </div>
        <p className="m-0 mt-1.5 font-ui text-sm font-semibold text-forest-body">
          Discipline Over Motivation.
        </p>
      </motion.div>
    </motion.div>
  );
}
