import { motion, useReducedMotion } from 'motion/react';

export interface ProgressBarProps {
  value: number;
  label?: string;
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const pct = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      role="img"
      aria-label={label ?? `${pct} percent complete`}
      className="h-2 w-full bg-light-sage rounded-full overflow-hidden"
    >
      <motion.div
        className="h-full bg-olive rounded-full"
        style={{ width: `${pct}%`, transformOrigin: 'left' }}
        initial={reducedMotion ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.5, ease: 'easeOut' }}
      />
    </div>
  );
}
