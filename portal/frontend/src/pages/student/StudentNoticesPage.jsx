import { useEffect, useState } from 'react'
import { apiRequest, formatDateTime } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'

export default function StudentNoticesPage() {
  const { showToast } = useToast()
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/notices')
      .then((res) => setNotices(res.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Notices & Announcements</h2>
        <p className="text-sm text-brand-700">Updates from your warden and PG owner.</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : !notices.length ? (
        <EmptyState title="No announcements" />
      ) : (
        <div className="space-y-4">
          {notices.map((n) => (
            <div key={n.id} className="card p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-brand-950">{n.title}</h3>
                <StatusBadge status={n.priority} />
              </div>
              <p className="text-xs text-brand-700">
                Posted by {n.posted_by_name} on {formatDateTime(n.created_at)}
              </p>
              <p className="text-sm text-brand-950">{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
