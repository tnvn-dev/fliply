interface Props { value: number; max: number; label: string; text: string }

export function Meter({ value, max, label, text }: Props) {
  const limit = Math.max(1, max);
  return <div className="meter" title={`${label}: ${text}`}>
    <progress aria-label={label} aria-valuetext={text} value={Math.min(value, limit)} max={limit} />
  </div>;
}
