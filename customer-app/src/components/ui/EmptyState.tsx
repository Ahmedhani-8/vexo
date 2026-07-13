import { type ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({ title, description, actionLabel, onAction, icon }: EmptyStateProps): JSX.Element {
  return (
    <Card className="px-6 py-10 text-center">
      {icon ? <div className="mb-4 flex justify-center text-brand-600">{icon}</div> : null}
      <h3 className="text-lg font-semibold text-ink-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-600">{description}</p>
      {actionLabel && onAction ? (
        <div className="mt-6">
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      ) : null}
    </Card>
  );
}
