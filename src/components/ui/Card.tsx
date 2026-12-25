import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  lift?: boolean;
}

export function Card({ children, lift = false, className = '', ...props }: CardProps) {
  return (
    <div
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
    </div>
  );
}
