export function StatCard({
  label,
  value,
  hint,
  unavailable,
}: {
  label: string;
  value?: string | number;
  hint?: string;
  unavailable?: boolean;
}) {
  return (
    <div className="stat-card">
      <span className="stat-card-label">{label}</span>
      <strong className={`stat-card-value${unavailable ? ' muted' : ''}`}>{unavailable ? '—' : (value ?? 0)}</strong>
      {hint && <span className="stat-card-hint">{hint}</span>}
    </div>
  );
}