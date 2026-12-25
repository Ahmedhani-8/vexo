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
  const base = 'inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand disabled:cursor-not-allowed disabled:opacity-60';
  const variants = {
    primary: 'btn-brand shadow-lg shadow-black/15 hover:opacity-90',
    secondary: 'surface-elevated text-ink-900 hover:bg-ink-50',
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
