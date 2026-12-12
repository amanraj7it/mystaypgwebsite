import { useCallback, useEffect, useState } from 'react'
import { apiRequest, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FilterBar from '../../components/FilterBar'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function OwnerStudentsPage() {
  const { selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedPropertyId) params.set('property_id', selectedPropertyId)
      if (activeFilter !== '') params.set('is_active', activeFilter)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const res = await apiRequest(`/students${qs}`)
      setStudents(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, activeFilter, showToast])

  useEffect(() => {
    load()
  }, [load])

  const filtered = students.filter((s) => {
    const q = search.toLowerCase()
    return (
      s.name?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.phone?.toLowerCase().includes(q)
    )
  })

  const columns = [
    { key: 'name', header: 'Resident', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-brand-700">{r.email}</p></div> },
    { key: 'phone', header: 'Phone' },
    {
      key: 'building',
      header: 'Building',
      render: (r) => r.active_tenancy?.property_name || r.property_name || 'Unassigned',
    },
    {
      key: 'room',
      header: 'Room / Bed',
      render: (r) =>
        r.active_tenancy
          ? `Room ${r.active_tenancy.room_number} (${r.active_tenancy.bed_id})`
          : 'Not Checked In',
    },
    {
      key: 'rent',
      header: 'Monthly Rent',
      render: (r) => (r.active_tenancy ? formatINR(r.active_tenancy.monthly_rent) : '—'),
    },
    { key: 'is_active', header: 'Status', render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} /> },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Resident Overview</h2>
        <p className="text-sm text-brand-700">Directory of all PG residents across your scoped buildings.</p>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search resident name, email, or phone...">
        <select value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)} className="input-field w-40">
          <option value="">All Statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </FilterBar>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={filtered} />}
    </div>
  )
}
