import { useEffect, useState } from 'react'
import { apiRequest, formatDate } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'

export default function StudentFoodMenuPage() {
  const { showToast } = useToast()
  const [menus, setMenus] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/food-menu')
      .then((res) => setMenus(res.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Weekly Food Menu</h2>
        <p className="text-sm text-brand-700">Daily breakfast, lunch, and dinner schedule for your PG.</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : !menus.length ? (
        <EmptyState title="No menu posted yet" description="Check back once your warden updates this week's meals." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {menus.map((m) => (
            <div key={m.id} className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-brand-950">{formatDate(m.date)}</p>
                {m.is_special && <StatusBadge status="pending" label="Special" />}
              </div>
              <div className="space-y-2 text-xs">
                <div className="rounded-xl bg-brand-50 border border-brand-100 p-2.5">
                  <span className="font-semibold text-brand-950">Breakfast:</span> {m.breakfast}
                </div>
                <div className="rounded-xl bg-brand-50 border border-brand-100 p-2.5">
                  <span className="font-semibold text-brand-950">Lunch:</span> {m.lunch}
                </div>
                <div className="rounded-xl bg-brand-50 border border-brand-100 p-2.5">
                  <span className="font-semibold text-brand-950">Dinner:</span> {m.dinner}
                </div>
              </div>
              {m.notes && <p className="text-xs text-brand-700 italic">{m.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
