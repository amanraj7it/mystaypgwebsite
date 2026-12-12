import { useCallback, useEffect, useState } from 'react'
import { Building2, IndianRupee, MessageSquareWarning, Users, BedDouble } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiRequest, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import StatCard from '../../components/StatCard'
import LoadingState from '../../components/LoadingState'

export default function OwnerOverviewPage() {
  const { selectedPropertyId, selectedProperty } = usePropertyScope()
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/dashboard/owner${qs}`)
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

  if (loading || !data) return <LoadingState message="Loading business overview..." />

  const monthly = data.pnl?.monthly || []
  const occData = data.occupancy_by_building || []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">
          Business Overview {selectedProperty ? `— ${selectedProperty.name}` : '— All Buildings'}
        </h2>
        <p className="text-sm text-brand-700">Real-time occupancy, collections, and portfolio profitability.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard title="Buildings" value={data.total_buildings} icon={Building2} />
        <StatCard title="Active Residents" value={data.total_students} icon={Users} />
        <StatCard
          title="Occupancy"
          value={`${data.occupancy_rate}%`}
          subtitle={`${data.occupied_beds} / ${data.total_beds} beds`}
          icon={BedDouble}
        />
        <StatCard title="Month Revenue" value={formatINR(data.monthly_revenue)} icon={IndianRupee} />
        <StatCard title="Open Complaints" value={data.open_complaints} icon={MessageSquareWarning} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-brand-950">Monthly Revenue vs Expenses</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid stroke="#E7DBEF" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#49225B" fontSize={12} />
                <YAxis stroke="#49225B" fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#49225B" strokeWidth={3} />
                <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#A56ABD" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-brand-950">Bed Occupancy by Building</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occData}>
                <CartesianGrid stroke="#E7DBEF" strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#49225B" fontSize={12} />
                <YAxis stroke="#49225B" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupied" name="Occupied Beds" fill="#6E3482" radius={[6, 6, 0, 0]} />
                <Bar dataKey="vacant" name="Vacant Beds" fill="#E7DBEF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
