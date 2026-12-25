import type { ReactNode } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';

export interface CardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: ReactNode;
  lift?: boolean;
  reveal?: boolean;
  revealIndex?: number;
}

export function Card({
  children,
  lift = false,
  reveal = true,
  revealIndex = 0,
  className = '',
  ...props
}: CardProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const shouldReveal = reveal && !reducedMotion;

  return (
    <motion.div
      initial={shouldReveal ? { opacity: 0, y: 16 } : false}
      whileInView={shouldReveal ? { opacity: 1, y: 0 } : undefined}
      viewport={shouldReveal ? { once: true, amount: 0.08 } : undefined}
      transition={
        shouldReveal
          ? {
              duration: 0.32,
              delay: Math.min(revealIndex * 0.06, 0.24),
              ease: 'easeOut',
            }
          : undefined
      }
      className={[
        'bg-ivory/92 border border-border rounded-[28px] p-5 shadow-[0_12px_32px_rgba(52,67,51,0.08)] min-w-0 box-border',
        lift ? 'card-lift' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </motion.div>
  );
}
