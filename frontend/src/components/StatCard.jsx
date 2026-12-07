import { Link } from 'react-router-dom'

export default function StatCard({ value, label, to, hint }) {
  const body = (
    <>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  )
  return to ? <Link to={to} className="stat stat-link">{body}</Link> : <div className="stat">{body}</div>
}
