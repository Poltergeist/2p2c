/** A row of toggle buttons; the current option is aria-pressed. */
export default function Switch<T extends string>({
  label,
  options,
  labels,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="border-line bg-raised flex rounded-full border p-1"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="aria-pressed:bg-ink aria-pressed:text-surface min-h-11 flex-1 rounded-full px-2 text-sm font-medium"
        >
          {labels[option]}
        </button>
      ))}
    </div>
  );
}
