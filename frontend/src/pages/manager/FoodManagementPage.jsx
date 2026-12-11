import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { apiRequest, formatDate } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'

export default function FoodManagementPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [menus, setMenus] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    property_id: '',
    date: new Date().toISOString().slice(0, 10),
    breakfast: '',
    lunch: '',
    dinner: '',
    is_special: false,
    notes: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/food-menu${qs}`)
      setMenus(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (selectedPropertyId) setForm((f) => ({ ...f, property_id: selectedPropertyId }))
    else if (properties.length && !form.property_id) setForm((f) => ({ ...f, property_id: properties[0].id }))
  }, [selectedPropertyId, properties, form.property_id])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/food-menu', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      showToast('Food menu saved')
      setModalOpen(false)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/food-menu/${id}`, { method: 'DELETE' })
      showToast('Menu entry deleted')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Food Management</h2>
          <p className="text-sm text-brand-700">Create and update daily breakfast, lunch, and dinner menus.</p>
        </div>
        <button onClick={() => setModalOpen(true)} disabled={!properties.length} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Set Daily Menu
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : !menus.length ? (
        <EmptyState title="No food menus scheduled" description="Click 'Set Daily Menu' to publish meals." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {menus.map((m) => (
            <div key={m.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-brand-950">{formatDate(m.date)}</p>
                  <p className="text-xs text-brand-700">{m.property_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  {m.is_special && <StatusBadge status="pending" label="Special" />}
                  <button onClick={() => handleDelete(m.id)} className="text-rose-700 hover:text-rose-900 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Save Daily Food Menu">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Building</label>
              <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className="input-field">
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Date</label>
              <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Breakfast</label>
            <input required value={form.breakfast} onChange={(e) => setForm({ ...form, breakfast: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Lunch</label>
            <input required value={form.lunch} onChange={(e) => setForm({ ...form, lunch: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Dinner</label>
            <input required value={form.dinner} onChange={(e) => setForm({ ...form, dinner: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Notes</label>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field" />
          </div>
          <label className="flex items-center gap-2 text-sm text-brand-950">
            <input type="checkbox" checked={form.is_special} onChange={(e) => setForm({ ...form, is_special: e.target.checked })} />
            Mark as Special Menu
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Menu'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
