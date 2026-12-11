import { useCallback, useEffect, useState } from 'react'
import { Building2, Edit2, Plus, Power } from 'lucide-react'
import { apiRequest } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function PropertiesPage() {
  const { reloadProperties } = usePropertyScope()
  const { showToast } = useToast()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deactivating, setDeactivating] = useState(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name: '',
    address: '',
    city: '',
    total_floors: 3,
    contact_number: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest('/properties?include_inactive=true')
      setItems(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', address: '', city: '', total_floors: 3, contact_number: '' })
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      name: p.name,
      address: p.address,
      city: p.city,
      total_floors: p.total_floors,
      contact_number: p.contact_number,
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await apiRequest(`/properties/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...form, total_floors: Number(form.total_floors) }),
        })
        showToast('Building updated')
      } else {
        await apiRequest('/properties', {
          method: 'POST',
          body: JSON.stringify({ ...form, total_floors: Number(form.total_floors) }),
        })
        showToast('Building created')
      }
      setModalOpen(false)
      await load()
      await reloadProperties()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (p) => {
    try {
      if (p.is_active) {
        await apiRequest(`/properties/${p.id}`, { method: 'DELETE' })
        showToast('Building deactivated')
      } else {
        await apiRequest(`/properties/${p.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: true }),
        })
        showToast('Building reactivated')
      }
      setDeactivating(null)
      await load()
      await reloadProperties()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">PG Management</h2>
          <p className="text-sm text-brand-700">Add, edit, or deactivate PG accommodation buildings.</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" />
          Add PG Building
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((p) => (
            <div key={p.id} className="card p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-brand-50 border border-brand-100 text-brand-700 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-brand-950">{p.name}</h3>
                    <p className="text-xs text-brand-700">{p.address}, {p.city}</p>
                  </div>
                </div>
                <StatusBadge status={p.is_active ? 'active' : 'inactive'} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-brand-50 border border-brand-100 rounded-xl p-3 text-xs">
                <div>
                  <p className="text-brand-700">Floors</p>
                  <p className="font-semibold text-brand-950">{p.total_floors}</p>
                </div>
                <div>
                  <p className="text-brand-700">Rooms</p>
                  <p className="font-semibold text-brand-950">{p.total_rooms ?? 0}</p>
                </div>
                <div>
                  <p className="text-brand-700">Occupancy</p>
                  <p className="font-semibold text-brand-950">{p.occupancy_rate ?? 0}%</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-brand-700 pt-1">
                <span>Contact: {p.contact_number}</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(p)} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => (p.is_active ? setDeactivating(p) : handleToggleActive(p))}
                    className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                  >
                    <Power className="w-3.5 h-3.5" /> {p.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Building' : 'Add PG Building'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Building Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Address</label>
            <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">City</label>
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Total Floors</label>
              <input type="number" min={1} required value={form.total_floors} onChange={(e) => setForm({ ...form, total_floors: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Contact Number</label>
            <input required value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} className="input-field" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Building'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deactivating)}
        onClose={() => setDeactivating(null)}
        onConfirm={() => handleToggleActive(deactivating)}
        title="Deactivate Building"
        message={`Deactivate ${deactivating?.name}? Existing records remain preserved.`}
        confirmText="Deactivate"
      />
    </div>
  )
}
