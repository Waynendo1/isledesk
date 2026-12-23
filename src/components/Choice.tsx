interface ChoiceProps<T extends string | number> {
  legend: string;
  name: string;
  options: readonly T[];
  /** Undefined until the person has chosen. */
  value: T | undefined;
  label: (option: T) => string;
  onChange: (option: T) => void;
  hideLegend?: boolean;
}

/** Radio group drawn as a row of buttons. Arrow keys work as usual. */
export function Choice<T extends string | number>({ legend, name, options, value, label, onChange, hideLegend }: ChoiceProps<T>) {
  return (
    <fieldset className="choice">
      <legend className={hideLegend ? 'visually-hidden' : undefined}>{legend}</legend>
      <div className="choice-options">
        {options.map((option) => (
          <label key={option} className="pill">
            <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
            <span>{label(option)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
