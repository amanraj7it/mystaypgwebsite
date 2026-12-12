import { useCallback, useEffect, useState } from 'react'
import { BedDouble, CalendarOff, IndianRupee, MessageSquareWarning, Users, Wrench } from 'lucide-react'
import { apiRequest, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import StatCard from '../../components/StatCard'
import LoadingState from '../../components/LoadingState'

export default function ManagerOverviewPage() {
  const { selectedPropertyId, selectedProperty, properties } = usePropertyScope()
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/dashboard/manager${qs}`)
      setData(res.data)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  if (loading || !data) return <LoadingState message="Loading building overview..." />

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">
          {selectedProperty ? selectedProperty.name : 'Assigned Buildings Overview'}
        </h2>
        <p className="text-sm text-brand-700">
          Managing {properties.length} assigned PG building{properties.length === 1 ? '' : 's'}.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Active Residents" value={data.total_students} subtitle={`${data.total_rooms} active rooms`} icon={Users} />
        <StatCard
          title="Occupied / Vacant Beds"
          value={`${data.occupied_beds} / ${data.vacant_beds}`}
          subtitle={`${data.occupancy_rate}% occupancy`}
          icon={BedDouble}
        />
        <StatCard
          title="Pending Rent Dues"
          value={formatINR(data.pending_rent_total)}
          subtitle={`${data.overdue_invoices} overdue invoices`}
          icon={IndianRupee}
        />
        <StatCard title="Open Complaints" value={data.open_complaints} icon={MessageSquareWarning} />
        <StatCard title="Pending Leaves" value={data.pending_leaves} icon={CalendarOff} />
        <StatCard title="Open Maintenance" value={data.open_maintenance} icon={Wrench} />
      </div>
    </div>
  )
}
