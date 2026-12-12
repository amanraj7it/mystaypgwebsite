import { useCallback, useEffect, useState } from 'react'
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
import { IndianRupee, TrendingUp } from 'lucide-react'
import { apiRequest, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import StatCard from '../../components/StatCard'
import LoadingState from '../../components/LoadingState'

export default function RevenueAnalyticsPage() {
  const { selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()
  const [pnl, setPnl] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/reports/pnl${qs}`)
      setPnl(res.data)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  if (loading || !pnl) return <LoadingState message="Loading revenue analytics..." />

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Revenue Analytics</h2>
        <p className="text-sm text-brand-700">Monthly rent collections and building-wise revenue trends.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Revenue" value={formatINR(pnl.summary.total_revenue)} icon={IndianRupee} />
        <StatCard title="Months Tracked" value={pnl.monthly.length} icon={TrendingUp} />
        <StatCard
          title="Avg Monthly Revenue"
          value={formatINR(pnl.monthly.length ? pnl.summary.total_revenue / pnl.monthly.length : 0)}
          icon={TrendingUp}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-brand-950">Revenue Trend (Monthly)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={pnl.monthly}>
                <CartesianGrid stroke="#E7DBEF" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#49225B" fontSize={12} />
                <YAxis stroke="#49225B" fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" name="Revenue (INR)" stroke="#49225B" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-brand-950">Revenue by Building</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnl.by_property}>
                <CartesianGrid stroke="#E7DBEF" strokeDasharray="3 3" />
                <XAxis dataKey="property_name" stroke="#49225B" fontSize={12} />
                <YAxis stroke="#49225B" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="revenue" name="Revenue (INR)" fill="#6E3482" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
