
export default function StatusBadge({ status = 'Completed' }) {
  return (
    <span className={`status-badge ${status.toLowerCase()}`}>
      {status}
    </span>
  );
}
