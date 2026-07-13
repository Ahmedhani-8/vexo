import { Minus, Plus } from 'lucide-react';
import { Button } from '../ui/Button';

interface QuantityStepperProps {
  value: number;
  onChange: (nextValue: number) => void;
}

export function QuantityStepper({ value, onChange }: QuantityStepperProps): JSX.Element {
  return (
    <div className="inline-flex items-center rounded-2xl border border-ink-200 bg-white p-1 shadow-sm">
      <Button variant="ghost" className="h-9 w-9 rounded-xl p-0" onClick={() => onChange(Math.max(1, value - 1))}>
        <Minus size={16} />
      </Button>
      <span className="min-w-10 px-3 text-center text-sm font-semibold text-ink-900">{value}</span>
      <Button variant="ghost" className="h-9 w-9 rounded-xl p-0" onClick={() => onChange(value + 1)}>
        <Plus size={16} />
      </Button>
    </div>
  );
}
