import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BedDouble, Building2, Calendar, IndianRupee, MessageSquareWarning } from 'lucide-react'
import { apiRequest, formatDate, formatINR } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function StudentDashboardPage() {
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/dashboard/student')
      .then((res) => setData(res.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  if (loading || !data) return <LoadingState message="Loading your PG dashboard..." />

  const { tenancy, property, room, upcoming_invoice: inv, open_complaints: openComp, recent_notices: notices } = data

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">My PG Dashboard</h2>
        <p className="text-sm text-brand-700">Your room assignment, upcoming rent, and building updates.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="PG Building"
          value={property?.name || 'Not Assigned'}
          subtitle={property ? `${property.address}, ${property.city}` : ''}
          icon={Building2}
        />
        <StatCard
          title="Room & Bed"
          value={room ? `Room ${room.room_number} (${tenancy?.bed_id})` : 'Not Checked In'}
          subtitle={room ? `${room.type} sharing • Floor ${room.floor}` : ''}
          icon={BedDouble}
        />
        <StatCard
          title="Monthly Rent"
          value={tenancy ? formatINR(tenancy.monthly_rent) : '—'}
          subtitle={inv ? `Due: ${formatDate(inv.due_date)}` : 'No invoice yet'}
          icon={IndianRupee}
        />
        <StatCard title="Open Complaints" value={openComp} icon={MessageSquareWarning} />
      </div>

      {inv && (
        <div className="card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-700" />
              <h3 className="text-base font-semibold text-brand-950">
                Rent Invoice — {String(inv.month).padStart(2, '0')}/{inv.year}
              </h3>
              <StatusBadge status={inv.status} />
            </div>
            <p className="text-sm text-brand-700">
              Total: <strong className="text-brand-950">{formatINR(inv.amount)}</strong> • Paid:{' '}
              {formatINR(inv.paid_amount)} • Due Date: {formatDate(inv.due_date)}
            </p>
          </div>
          {inv.status !== 'paid' && (
            <Link to="/resident/payments" className="btn-primary text-sm">
              Pay Rent Online
            </Link>
          )}
        </div>
      )}

      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-brand-950">Recent Notices</h3>
          <Link to="/resident/notices" className="text-xs font-semibold text-brand-700 hover:text-brand-950">
            View All
          </Link>
        </div>
        {!notices?.length ? (
          <p className="text-sm text-brand-700">No notices posted for your building yet.</p>
        ) : (
          <div className="space-y-3">
            {notices.map((n) => (
              <div key={n.id} className="rounded-xl bg-brand-50 border border-brand-100 p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-brand-950">{n.title}</p>
                  <StatusBadge status={n.priority} />
                </div>
                <p className="text-xs text-brand-700">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
