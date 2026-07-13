import type { HTMLAttributes } from 'react';
import clsx from 'clsx';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div className={clsx('rounded-3xl border border-white/70 bg-white/90 shadow-lg shadow-ink-950/5 backdrop-blur', className)} {...props} />;
}
