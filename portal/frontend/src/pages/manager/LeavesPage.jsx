import { useCallback, useEffect, useState } from 'react'
import { apiRequest, formatDate } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function LeavesPage() {
  const { selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/leaves${qs}`)
      setLeaves(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  const review = async (id, status) => {
    try {
      await apiRequest(`/leaves/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      showToast(`Leave request ${status}`)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const columns = [
    { key: 'student_name', header: 'Resident' },
    { key: 'property_name', header: 'Building' },
    { key: 'dates', header: 'Duration', render: (r) => `${formatDate(r.from_date)} → ${formatDate(r.to_date)}` },
    { key: 'reason', header: 'Reason' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) =>
        r.status === 'pending' ? (
          <div className="flex gap-2">
            <button onClick={() => review(r.id, 'approved')} className="btn-primary text-xs py-1 px-2.5">Approve</button>
            <button onClick={() => review(r.id, 'rejected')} className="btn-secondary text-xs py-1 px-2.5">Reject</button>
          </div>
        ) : (
          <span className="text-xs text-brand-400">Reviewed</span>
        ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Leave Requests</h2>
        <p className="text-sm text-brand-700">Approve or reject resident overnight/outstation leave requests.</p>
      </div>
      {loading ? <LoadingState /> : <DataTable columns={columns} rows={leaves} />}
    </div>
  )
}
