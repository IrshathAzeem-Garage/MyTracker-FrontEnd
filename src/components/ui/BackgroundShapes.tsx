import type { RefObject } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

export function BackgroundShapes({
  scrollRef,
  enableParallax = false,
}: {
  scrollRef?: RefObject<HTMLDivElement | null>;
  enableParallax?: boolean;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const { scrollY } = useScroll(scrollRef ? { container: scrollRef } : undefined);
  const yRight = useTransform(scrollY, [0, 1000], [0, 120]);
  const yLeft = useTransform(scrollY, [0, 1000], [0, 80]);
  const activeParallax = enableParallax && !reducedMotion && Boolean(scrollRef);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-x-clip"
    >
      <motion.svg
        viewBox="0 0 120 240"
        style={activeParallax ? { y: yRight } : undefined}
        className="pointer-events-none absolute -right-[22px] -top-[12px] w-[150px] opacity-[0.16] text-olive will-change-transform"
      >
        <path d="M56 240C62 170 56 110 74 24" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M60 200q22 -14 44 -4q-13.2 16 -44 4z" fill="currentColor" />
        <path d="M58 170q-22 -14 -44 -4q13.2 16 44 4z" fill="currentColor" />
        <path d="M62 140q20 -14 40 -4q-12 16 -40 4z" fill="currentColor" />
        <path d="M60 112q-20 -14 -40 -4q12 16 40 4z" fill="currentColor" />
        <path d="M64 86q17 -14 34 -4q-10.2 16 -34 4z" fill="currentColor" />
        <path d="M66 62q-15 -14 -30 -4q9 16 30 4z" fill="currentColor" />
        <path d="M70 40q12 -14 24 -4q-7.2 16 -24 4z" fill="currentColor" />
      </motion.svg>
      <motion.svg
        viewBox="0 0 120 240"
        style={activeParallax ? { y: yLeft } : undefined}
        className="pointer-events-none absolute -left-[46px] top-[420px] w-[150px] opacity-[0.11] -scale-x-100 text-olive will-change-transform"
      >
        <path d="M56 240C62 170 56 110 74 24" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M60 200q22 -14 44 -4q-13.2 16 -44 4z" fill="currentColor" />
        <path d="M58 170q-22 -14 -44 -4q13.2 16 44 4z" fill="currentColor" />
        <path d="M62 140q20 -14 40 -4q-12 16 -40 4z" fill="currentColor" />
        <path d="M60 112q-20 -14 -40 -4q12 16 40 4z" fill="currentColor" />
        <path d="M64 86q17 -14 34 -4q-10.2 16 -34 4z" fill="currentColor" />
        <path d="M66 62q-15 -14 -30 -4q9 16 30 4z" fill="currentColor" />
        <path d="M70 40q12 -14 24 -4q-7.2 16 -24 4z" fill="currentColor" />
      </motion.svg>
    </div>
  );
}
