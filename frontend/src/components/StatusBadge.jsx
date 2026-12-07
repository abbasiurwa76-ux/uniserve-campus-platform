// Coloured pills. StatusBadge works for complaint, booking and maintenance statuses.
export default function StatusBadge({ status }) {
  const cls = status.toLowerCase().replace(/\s+/g, '-')
  return <span className={`badge badge-${cls}`}>{status}</span>
}

export function PriorityBadge({ priority }) {
  return <span className={`badge badge-priority-${priority.toLowerCase()}`}>{priority}</span>
}
