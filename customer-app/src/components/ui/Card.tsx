import type { HTMLAttributes } from 'react';
import clsx from 'clsx';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div className={clsx('rounded-3xl border border-ink-200/60 bg-ink-50/92 text-ink-950 shadow-lg shadow-black/5 backdrop-blur', className)} {...props} />;
}
