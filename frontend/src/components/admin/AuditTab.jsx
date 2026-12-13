import { useState } from 'react'
import Pagination from '../Pagination'
import { useData } from '../../context/DataContext'
import { fmtDateTime, paginate } from '../../utils/format'

export default function AuditTab() {
  const { audit, userName } = useData()
  const [page, setPage] = useState(1)
  const size = 10

  return (
    <div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Item</th><th>Details</th></tr></thead>
          <tbody>
            {paginate(audit, page, size).map((a) => (
              <tr key={a.id}>
                <td>{fmtDateTime(a.createdAt)}</td><td>{userName(a.userId)}</td><td>{a.action}</td>
                <td>{a.entityType} #{a.entityId}</td><td>{a.details}</td>
              </tr>
            ))}
            {audit.length === 0 && <tr><td colSpan="5" className="empty-row">No activity recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={audit.length} pageSize={size} onChange={setPage} />
    </div>
  )
}
