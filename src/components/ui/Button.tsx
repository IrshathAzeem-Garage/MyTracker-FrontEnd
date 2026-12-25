import { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  fullWidth?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-olive text-white border-0 hover:bg-forest',
  secondary: 'bg-champagne text-forest border-0',
  outline: 'bg-ivory text-forest border border-border hover:bg-light-sage',
  ghost: 'bg-transparent text-forest-soft hover:text-forest border-0',
  danger: 'bg-ivory text-miss border border-miss-border hover:bg-pale-champagne',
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
        'inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full px-5 font-ui font-bold text-sm cursor-pointer whitespace-nowrap',
        'transition-[transform,background-color,color] duration-300 active:scale-92 disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100',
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
