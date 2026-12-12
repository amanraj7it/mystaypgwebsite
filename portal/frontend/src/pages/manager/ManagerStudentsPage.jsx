import { useCallback, useEffect, useState } from 'react'
import { Edit2, Plus } from 'lucide-react'
import { apiRequest } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FilterBar from '../../components/FilterBar'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function ManagerStudentsPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: 'Student@123',
    property_id: '',
    is_active: true,
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/students${qs}`)
      setStudents(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm({
      name: '',
      email: '',
      phone: '',
      password: 'Student@123',
      property_id: selectedPropertyId || properties[0]?.id || '',
      is_active: true,
    })
    setModalOpen(true)
  }

  const openEdit = (s) => {
    setEditing(s)
    setForm({
      name: s.name,
      email: s.email,
      phone: s.phone,
      password: '',
      property_id: s.assigned_property_ids?.[0] || properties[0]?.id || '',
      is_active: s.is_active,
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await apiRequest(`/students/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: form.name,
            phone: form.phone,
            property_id: form.property_id,
            is_active: form.is_active,
          }),
        })
        showToast('Resident updated')
      } else {
        await apiRequest('/students', {
          method: 'POST',
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            phone: form.phone,
            password: form.password,
            property_id: form.property_id,
          }),
        })
        showToast('Resident registered')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const filtered = students.filter((s) => {
    const q = search.toLowerCase()
    return s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q) || s.phone?.toLowerCase().includes(q)
  })

  const columns = [
    { key: 'name', header: 'Resident', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-brand-700">{r.email}</p></div> },
    { key: 'phone', header: 'Phone' },
    {
      key: 'tenancy',
      header: 'Room / Bed',
      render: (r) =>
        r.active_tenancy ? `Room ${r.active_tenancy.room_number} (${r.active_tenancy.bed_id})` : 'Not Checked In',
    },
    { key: 'is_active', header: 'Status', render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => (
        <button onClick={() => openEdit(r)} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1">
          <Edit2 className="w-3.5 h-3.5" /> Edit
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Residents</h2>
          <p className="text-sm text-brand-700">Register, update, and manage resident accounts in assigned buildings.</p>
        </div>
        <button onClick={openCreate} disabled={!properties.length} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Register Resident
        </button>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search resident name, email, or phone..." />

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={filtered} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Resident' : 'Register Resident'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Full Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
          </div>
          {!editing && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-950">Email (Login ID)</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-950">Initial Password</label>
                <input type="text" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" />
              </div>
            </>
          )}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Phone</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Assigned Building</label>
            <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className="input-field">
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm text-brand-950">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
              Account Active
            </label>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Resident'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
