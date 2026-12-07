import { useState } from 'react'
import { Link } from 'react-router-dom'
import Pagination from './Pagination'
import StatusBadge, { PriorityBadge } from './StatusBadge'
import { useData } from '../context/DataContext'
import { PRIORITIES, STATUSES } from '../services/mockData'
import { fmtDate, paginate } from '../utils/format'

const RANK = { High: 0, Medium: 1, Low: 2 }

// Complaint list with search, filters, sorting and pagination (FR-12).
// renderActions(complaint) can add buttons in an extra column.
export default function ComplaintTable({ complaints, showDepartment = true, showSubmitter = false, renderActions, pageSize = 6, emptyText = 'No complaints found.' }) {
  const { userName, deptName } = useData()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)

  const change = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }
  const q = search.trim().toLowerCase().replace('#', '')
  const rows = complaints
    .filter(
      (c) =>
        (!q || c.title.toLowerCase().includes(q) || String(c.id) === q || userName(c.userId).toLowerCase().includes(q)) &&
        (!status || c.status === status) &&
        (!priority || c.priority === priority)
    )
    .sort((a, b) =>
      sort === 'oldest'
        ? a.createdAt.localeCompare(b.createdAt)
        : sort === 'priority'
          ? RANK[a.priority] - RANK[b.priority] || b.createdAt.localeCompare(a.createdAt)
          : b.createdAt.localeCompare(a.createdAt)
    )
  const visible = paginate(rows, page, pageSize)
  const columns = 5 + (showDepartment ? 1 : 0) + (showSubmitter ? 1 : 0) + (renderActions ? 1 : 0)

  return (
    <div>
      <div className="filters no-print">
        <input aria-label="Search complaints" placeholder="Search by title, ID or name" value={search} onChange={change(setSearch)} />
        <select aria-label="Filter by status" value={status} onChange={change(setStatus)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by priority" value={priority} onChange={change(setPriority)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select aria-label="Sort complaints" value={sort} onChange={change(setSort)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="priority">Highest priority</option>
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Title</th>
              {showSubmitter && <th>Submitted by</th>}
              {showDepartment && <th>Department</th>}
              <th>Priority</th><th>Status</th>
              {renderActions && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.id}>
                <td>#{c.id}</td>
                <td><Link to={`/complaints/${c.id}`}>{c.title}</Link><div className="hint">{fmtDate(c.createdAt)}</div></td>
                {showSubmitter && <td>{userName(c.userId)}</td>}
                {showDepartment && <td>{deptName(c.departmentId)}</td>}
                <td><PriorityBadge priority={c.priority} /></td>
                <td><StatusBadge status={c.status} /></td>
                {renderActions && <td className="row-actions">{renderActions(c)}</td>}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={columns} className="empty-row">{emptyText}</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={rows.length} pageSize={pageSize} onChange={setPage} />
    </div>
  )
}
