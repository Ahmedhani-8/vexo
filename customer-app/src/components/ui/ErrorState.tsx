import { TriangleAlert } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }: ErrorStateProps): JSX.Element {
  return (
    <Card className="px-6 py-10 text-center">
      <div className="mb-4 flex justify-center text-rose-500">
        <TriangleAlert size={28} />
      </div>
      <h3 className="text-lg font-semibold text-ink-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-600">{description}</p>
      {onRetry ? (
        <div className="mt-6">
          <Button onClick={onRetry}>Try again</Button>
        </div>
      ) : null}
    </Card>
  );
}
