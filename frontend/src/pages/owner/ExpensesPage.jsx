import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { apiRequest, formatDate, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FilterBar from '../../components/FilterBar'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

const CATEGORIES = ['food', 'electricity', 'water', 'salary', 'maintenance', 'other']

export default function ExpensesPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    property_id: '',
    category: 'food',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    description: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedPropertyId) params.set('property_id', selectedPropertyId)
      if (categoryFilter) params.set('category', categoryFilter)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const res = await apiRequest(`/expenses${qs}`)
      setItems(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, categoryFilter, showToast])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (selectedPropertyId) setForm((f) => ({ ...f, property_id: selectedPropertyId }))
    else if (properties.length && !form.property_id) setForm((f) => ({ ...f, property_id: properties[0].id }))
  }, [selectedPropertyId, properties, form.property_id])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/expenses', {
        method: 'POST',
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      })
      showToast('Expense recorded')
      setModalOpen(false)
      setForm((f) => ({ ...f, amount: '', description: '' }))
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/expenses/${id}`, { method: 'DELETE' })
      showToast('Expense removed')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const filtered = items.filter((e) => {
    const q = search.toLowerCase()
    return e.description?.toLowerCase().includes(q) || e.property_name?.toLowerCase().includes(q)
  })

  const totalAmount = filtered.reduce((acc, e) => acc + Number(e.amount || 0), 0)

  const columns = [
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
    { key: 'property_name', header: 'Building' },
    { key: 'category', header: 'Category', render: (r) => <StatusBadge status="normal" label={r.category} /> },
    { key: 'description', header: 'Description' },
    { key: 'amount', header: 'Amount', render: (r) => <span className="font-semibold">{formatINR(r.amount)}</span> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => (
        <button onClick={() => handleDelete(r.id)} className="text-rose-700 hover:text-rose-900 p-1" title="Delete">
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Expense Management</h2>
          <p className="text-sm text-brand-700">
            Total filtered expenses: <strong className="text-brand-950">{formatINR(totalAmount)}</strong>
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} disabled={!properties.length} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add Expense
        </button>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search description or building...">
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-field w-44">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="capitalize">
              {c}
            </option>
          ))}
        </select>
      </FilterBar>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={filtered} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Expense">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Building</label>
            <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className="input-field">
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field capitalize">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Amount (INR)</label>
              <input type="number" min={1} required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Date</label>
            <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Description</label>
            <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Monthly electricity bill" className="input-field" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Expense'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
