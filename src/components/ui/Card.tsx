import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  lift?: boolean;
}

export function Card({ children, lift = false, className = '', ...props }: CardProps) {
  return (
    <div
      className={[
        'bg-[var(--card)] border border-[var(--line)] rounded-[22px] p-4 shadow-[0_8px_24px_rgba(23,45,37,0.06)] min-w-0',
        lift ? 'card-lift' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
