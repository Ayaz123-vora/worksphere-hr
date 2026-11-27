export default function StatCard({ title, value, icon: Icon, subtitle }) {
  return (
    <div className="stat-card">
      <div className="stat-info">
        <span>{title}</span>
        <h3>{value}</h3>
        {subtitle && <small style={{ color: 'var(--text-muted)' }}>{subtitle}</small>}
      </div>
      {Icon && (
        <div className="stat-icon">
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
