// Simple horizontal bar chart. items = [{ label, value }]
export default function BarList({ items, empty = 'No data yet.' }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  if (items.length === 0) return <p className="hint">{empty}</p>
  return (
    <div className="bars">
      {items.map((i) => (
        <div className="bar-row" key={i.label}>
          <span className="bar-label">{i.label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(i.value / max) * 100}%` }} /></div>
          <span className="bar-value">{i.value}</span>
        </div>
      ))}
    </div>
  )
}
