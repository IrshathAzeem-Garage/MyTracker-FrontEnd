export interface ProgressBarProps {
  value: number;
  label?: string;
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="img"
      aria-label={label ?? `${pct} percent complete`}
      className="h-2 w-full bg-light-sage rounded-full overflow-hidden"
    >
      <div
        className="h-full bg-olive rounded-full transition-[width] duration-300 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
