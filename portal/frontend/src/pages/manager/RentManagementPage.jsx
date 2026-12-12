import { useCallback, useEffect, useState } from 'react'
import { FilePlus2 } from 'lucide-react'
import { apiRequest, formatDate, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FilterBar from '../../components/FilterBar'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function RentManagementPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const now = new Date()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [genOpen, setGenOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [genForm, setGenForm] = useState({
    property_id: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    due_day: 5,
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedPropertyId) params.set('property_id', selectedPropertyId)
      if (statusFilter) params.set('status', statusFilter)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const res = await apiRequest(`/invoices${qs}`)
      setInvoices(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, statusFilter, showToast])

  useEffect(() => {
    load()
  }, [load])

  const handleGenerate = async (e) => {
    e.preventDefault()
    setGenerating(true)
    try {
      const res = await apiRequest('/invoices/generate', {
        method: 'POST',
        body: JSON.stringify({
          property_id: genForm.property_id || null,
          month: Number(genForm.month),
          year: Number(genForm.year),
          due_day: Number(genForm.due_day),
        }),
      })
      showToast(res.message)
      setGenOpen(false)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setGenerating(false)
    }
  }

  const filtered = invoices.filter((i) => {
    const q = search.toLowerCase()
    return i.student_name?.toLowerCase().includes(q) || i.property_name?.toLowerCase().includes(q)
  })

  const columns = [
    { key: 'student_name', header: 'Resident', render: (r) => <div><p className="font-medium">{r.student_name}</p><p className="text-xs text-brand-700">{r.property_name}</p></div> },
    { key: 'period', header: 'Period', render: (r) => `${String(r.month).padStart(2, '0')}/${r.year}` },
    { key: 'due_date', header: 'Due Date', render: (r) => formatDate(r.due_date) },
    { key: 'amount', header: 'Amount', render: (r) => formatINR(r.amount) },
    { key: 'paid_amount', header: 'Paid', render: (r) => formatINR(r.paid_amount) },
    { key: 'balance_due', header: 'Balance', render: (r) => <span className="font-semibold">{formatINR(r.balance_due)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Rent Management</h2>
          <p className="text-sm text-brand-700">Track due, paid, and overdue invoices or generate monthly rent bills.</p>
        </div>
        <button onClick={() => { setGenForm((f) => ({ ...f, property_id: selectedPropertyId })); setGenOpen(true) }} className="btn-primary flex items-center gap-2 text-sm">
          <FilePlus2 className="w-4 h-4" /> Generate Invoices
        </button>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search resident or building...">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-40">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="partial">Partial</option>
          <option value="overdue">Overdue</option>
          <option value="paid">Paid</option>
        </select>
      </FilterBar>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={filtered} />}

      <Modal open={genOpen} onClose={() => setGenOpen(false)} title="Generate Monthly Rent Invoices">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Building Scope</label>
            <select value={genForm.property_id} onChange={(e) => setGenForm({ ...genForm, property_id: e.target.value })} className="input-field">
              <option value="">All Assigned Buildings</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Month (1-12)</label>
              <input type="number" min={1} max={12} required value={genForm.month} onChange={(e) => setGenForm({ ...genForm, month: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Year</label>
              <input type="number" min={2020} max={2100} required value={genForm.year} onChange={(e) => setGenForm({ ...genForm, year: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Due Day</label>
              <input type="number" min={1} max={28} required value={genForm.due_day} onChange={(e) => setGenForm({ ...genForm, due_day: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setGenOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={generating} className="btn-primary">{generating ? 'Generating...' : 'Generate Invoices'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
