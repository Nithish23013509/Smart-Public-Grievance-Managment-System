const statusLabels = {
  SUBMITTED: 'Submitted',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const StatusBadge = ({ status }) => {
  const label = statusLabels[status] || status?.replaceAll('_', ' ').toLowerCase() || 'Unknown';
  const style = statusLabels[status] ? status.toLowerCase().replaceAll('_', '') : 'unknown';
  return <span className={`badge badge-${style}`}><span className="badge-dot" aria-hidden="true" />{label}</span>;
};

export default StatusBadge;
