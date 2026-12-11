import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BedDouble } from 'lucide-react'
import { apiRequest } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import StatCard from '../../components/StatCard'
import DataTable from '../../components/DataTable'
import LoadingState from '../../components/LoadingState'

export default function OccupancyAnalyticsPage() {
  const { selectedPropertyId } = usePropertyScope()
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

  if (loading || !data) return <LoadingState message="Loading occupancy analytics..." />

  const pieData = [
    { name: 'Occupied Beds', value: data.occupied_beds },
    { name: 'Vacant Beds', value: data.vacant_beds },
  ]
  const PIE_COLORS = ['#6E3482', '#E7DBEF']

  const cols = [
    { key: 'name', header: 'Building' },
    { key: 'total', header: 'Total Beds' },
    { key: 'occupied', header: 'Occupied' },
    { key: 'vacant', header: 'Vacant' },
    { key: 'rate', header: 'Occupancy %', render: (r) => <span className="font-semibold">{r.rate}%</span> },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Occupancy Analytics</h2>
        <p className="text-sm text-brand-700">Bed utilization across buildings and floors.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Beds" value={data.total_beds} icon={BedDouble} />
        <StatCard title="Occupied Beds" value={data.occupied_beds} icon={BedDouble} />
        <StatCard title="Vacant Beds" value={data.vacant_beds} subtitle={`${data.occupancy_rate}% occupied`} icon={BedDouble} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-brand-950">Occupied vs Vacant by Building</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.occupancy_by_building}>
                <CartesianGrid stroke="#E7DBEF" strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#49225B" fontSize={12} />
                <YAxis stroke="#49225B" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupied" name="Occupied" stackId="a" fill="#49225B" />
                <Bar dataKey="vacant" name="Vacant" stackId="a" fill="#A56ABD" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-brand-950">Overall Bed Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <DataTable columns={cols} rows={data.occupancy_by_building} />
    </div>
  )
}
