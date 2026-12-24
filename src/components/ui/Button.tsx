import { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  fullWidth?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[linear-gradient(135deg,#176B55,#2A8F70)] text-white border-0 shadow-[0_8px_18px_rgba(23,107,85,0.3)]',
  secondary: 'bg-[var(--soft)] text-[var(--pri)] border-0',
  outline: 'bg-[var(--card)] text-[var(--ink)] border border-[var(--line)]',
  ghost: 'bg-transparent text-[var(--mut)] hover:text-[var(--ink)] border-0',
  danger: 'bg-[var(--card)] text-[#C65B55] border border-[var(--line)]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', fullWidth = false, className = '', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={[
        'inline-flex items-center justify-center gap-2 min-h-[44px] rounded-[14px] px-4 font-extrabold text-sm cursor-pointer whitespace-nowrap',
        'transition-[transform,background-color,color] duration-200 active:scale-94 disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pri)]',
        variantClasses[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
});
