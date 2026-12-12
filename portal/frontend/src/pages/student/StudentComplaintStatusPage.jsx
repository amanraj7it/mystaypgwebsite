import { useEffect, useState } from 'react'
import { apiRequest, formatDateTime } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'

export default function StudentComplaintStatusPage() {
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/complaints')
      .then((res) => setItems(res.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">My Complaint Status</h2>
        <p className="text-sm text-brand-700">Track progress and resolution notes on your submitted issues.</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : !items.length ? (
        <EmptyState title="No complaints submitted" description="Use the Complaints page if you need maintenance help." />
      ) : (
        <div className="space-y-4">
          {items.map((c) => (
            <div key={c.id} className="card p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-brand-950">{c.title}</h3>
                  <p className="text-xs text-brand-700">
                    {c.category} • Submitted {formatDateTime(c.created_at)}
                  </p>
                </div>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-sm text-brand-950">{c.description}</p>
              {c.resolution_notes && (
                <div className="rounded-xl bg-brand-50 border border-brand-100 p-3 text-xs text-brand-950">
                  <strong>Resolution Note:</strong> {c.resolution_notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
