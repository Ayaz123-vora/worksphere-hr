const badgeClassMap = {
  Active: 'badge-success',
  Present: 'badge-success',
  Approved: 'badge-success',
  'Work From Home': 'badge-info',
  'On Leave': 'badge-warning',
  Late: 'badge-warning',
  Pending: 'badge-warning',
  'Half Day': 'badge-info',
  Inactive: 'badge-neutral',
  Cancelled: 'badge-neutral',
  Resigned: 'badge-danger',
  Absent: 'badge-danger',
  Rejected: 'badge-danger',
};

export default function StatusBadge({ status }) {
  const cls = badgeClassMap[status] || 'badge-neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
}
