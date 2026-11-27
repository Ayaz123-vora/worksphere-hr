export default function SimpleBarChart({ items = [], color = 'var(--primary)' }) {
  if (!items.length) {
    return <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No data available.</p>;
  }

  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <div className="bar-list">
      {items.map((item) => {
        const pct = Math.round((item.count / max) * 100);
        return (
          <div key={item.name}>
            <div className="bar-item-header">
              <span>{item.name}</span>
              <strong>{item.count}</strong>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
