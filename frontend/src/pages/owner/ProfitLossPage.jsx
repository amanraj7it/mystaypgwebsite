import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { IndianRupee, Receipt, TrendingUp } from 'lucide-react'
import { apiRequest, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import StatCard from '../../components/StatCard'
import DataTable from '../../components/DataTable'
import LoadingState from '../../components/LoadingState'

export default function ProfitLossPage() {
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

  if (loading || !pnl) return <LoadingState message="Calculating Profit & Loss..." />

  const monthlyCols = [
    { key: 'month', header: 'Month' },
    { key: 'revenue', header: 'Revenue', render: (r) => formatINR(r.revenue) },
    { key: 'expenses', header: 'Expenses', render: (r) => formatINR(r.expenses) },
    { key: 'profit', header: 'Net P&L', render: (r) => <span className="font-semibold">{formatINR(r.profit)}</span> },
  ]

  const propCols = [
    { key: 'property_name', header: 'Building' },
    { key: 'revenue', header: 'Revenue', render: (r) => formatINR(r.revenue) },
    { key: 'expenses', header: 'Expenses', render: (r) => formatINR(r.expenses) },
    { key: 'profit', header: 'Net P&L', render: (r) => <span className="font-semibold">{formatINR(r.profit)}</span> },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Profit & Loss Statement</h2>
        <p className="text-sm text-brand-700">Revenue minus expenses, broken down monthly and per building.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Revenue" value={formatINR(pnl.summary.total_revenue)} icon={IndianRupee} />
        <StatCard title="Total Expenses" value={formatINR(pnl.summary.total_expenses)} icon={Receipt} />
        <StatCard title="Net Profit / Loss" value={formatINR(pnl.summary.net_profit)} icon={TrendingUp} />
      </div>

      <div className="card p-6 space-y-4">
        <h3 className="text-base font-semibold text-brand-950">Monthly Revenue, Expenses & Profit</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pnl.monthly}>
              <CartesianGrid stroke="#E7DBEF" strokeDasharray="3 3" />
              <XAxis dataKey="month" stroke="#49225B" fontSize={12} />
              <YAxis stroke="#49225B" fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="revenue" name="Revenue" fill="#49225B" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#A56ABD" radius={[6, 6, 0, 0]} />
              <Bar dataKey="profit" name="Net Profit" fill="#6E3482" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h3 className="text-base font-semibold text-brand-950">Monthly Table</h3>
          <DataTable columns={monthlyCols} rows={pnl.monthly} />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-semibold text-brand-950">Building Breakdown</h3>
          <DataTable columns={propCols} rows={pnl.by_property} />
        </div>
      </div>
    </div>
  )
}
