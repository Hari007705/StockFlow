export default function StatCard({ label, value, hint, icon: Icon, tone = 'primary' }) {
  return (
    <div className="card stat-card">
      <div>
        <div className="label">{label}</div>
        <div className="value">{value}</div>
        {hint && <div className="hint">{hint}</div>}
      </div>
      <div className={`stat-icon tone-${tone}`}>
        <Icon size={20} />
      </div>
    </div>
  );
}
