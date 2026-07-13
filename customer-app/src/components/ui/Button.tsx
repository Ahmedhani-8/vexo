import { forwardRef, type ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', fullWidth = false, ...props },
  ref,
) {
  const base = 'inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-60';
  const variants = {
    primary: 'bg-ink-950 text-white shadow-lg shadow-ink-950/15 hover:bg-ink-800',
    secondary: 'bg-white text-ink-900 ring-1 ring-inset ring-ink-200 hover:bg-ink-50',
    ghost: 'bg-transparent text-ink-700 hover:bg-ink-100',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
  } as const;

  return (
    <button
      ref={ref}
      className={clsx(base, variants[variant], fullWidth && 'w-full', className)}
      {...props}
    />
  );
});
