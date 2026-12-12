import { useCallback, useEffect, useState } from 'react'
import { apiRequest, formatDateTime } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FilterBar from '../../components/FilterBar'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function AuditLogsPage() {
  const { showToast } = useToast()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [entityFilter, setEntityFilter] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = entityFilter ? `?entity=${entityFilter}` : ''
      const res = await apiRequest(`/audit-logs${qs}`)
      setLogs(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [entityFilter, showToast])

  useEffect(() => {
    load()
  }, [load])

  const filtered = logs.filter((l) => {
    const q = search.toLowerCase()
    return (
      l.user_name?.toLowerCase().includes(q) ||
      l.action?.toLowerCase().includes(q) ||
      l.entity?.toLowerCase().includes(q)
    )
  })

  const columns = [
    { key: 'timestamp', header: 'Timestamp', render: (r) => formatDateTime(r.timestamp) },
    { key: 'user_name', header: 'Actor', render: (r) => <div><p className="font-medium">{r.user_name}</p><p className="text-xs text-brand-700 capitalize">{r.user_role}</p></div> },
    { key: 'action', header: 'Action', render: (r) => <StatusBadge status="normal" label={r.action} /> },
    { key: 'entity', header: 'Entity' },
    { key: 'details', header: 'Details', render: (r) => <span className="text-xs font-mono text-brand-700">{JSON.stringify(r.details || {})}</span> },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Audit Logs</h2>
        <p className="text-sm text-brand-700">Immutable record of system mutations, logins, and payments.</p>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search actor, action, or entity...">
        <select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)} className="input-field w-44">
          <option value="">All Entities</option>
          <option value="property">Property</option>
          <option value="manager">Manager</option>
          <option value="room">Room</option>
          <option value="student">Resident</option>
          <option value="tenancy">Tenancy</option>
          <option value="payment">Payment</option>
          <option value="expense">Expense</option>
          <option value="complaint">Complaint</option>
        </select>
      </FilterBar>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={filtered} />}
    </div>
  )
}
