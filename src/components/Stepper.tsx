import { format } from '../utils/format';
import type { Messages } from '../locales';

interface StepperProps {
  t: Messages;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/** A small number with minus and plus buttons. */
export function Stepper({ t, label, value, min, max, onChange }: StepperProps) {
  // aria-disabled keeps keyboard focus on the button when the limit is reached.
  const step = (change: number, name: string, sign: string) => {
    const next = value + change;
    const blocked = next < min || next > max;
    return (
      <button type="button" aria-label={format(name, { what: label })} aria-disabled={blocked} onClick={() => !blocked && onChange(next)}>
        {sign}
      </button>
    );
  };
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      {step(-1, t.planner.fewer, '−')}
      <output>{value}</output>
      {step(1, t.planner.more, '+')}
    </div>
  );
}
