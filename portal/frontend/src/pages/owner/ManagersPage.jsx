import { useCallback, useEffect, useState } from 'react'
import { Edit2, Plus } from 'lucide-react'
import { apiRequest } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function ManagersPage() {
  const { properties } = usePropertyScope()
  const { showToast } = useToast()

  const [managers, setManagers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    assigned_property_ids: [],
    is_active: true,
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest('/managers')
      setManagers(res.data || [])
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
    setForm({ name: '', email: '', phone: '', password: '', assigned_property_ids: [], is_active: true })
    setModalOpen(true)
  }

  const openEdit = (m) => {
    setEditing(m)
    setForm({
      name: m.name,
      email: m.email,
      phone: m.phone,
      password: '',
      assigned_property_ids: m.assigned_property_ids || [],
      is_active: m.is_active,
    })
    setModalOpen(true)
  }

  const toggleProp = (pid) => {
    setForm((prev) => {
      const exists = prev.assigned_property_ids.includes(pid)
      return {
        ...prev,
        assigned_property_ids: exists
          ? prev.assigned_property_ids.filter((x) => x !== pid)
          : [...prev.assigned_property_ids, pid],
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await apiRequest(`/managers/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: form.name,
            phone: form.phone,
            assigned_property_ids: form.assigned_property_ids,
            is_active: form.is_active,
          }),
        })
        showToast('Manager updated')
      } else {
        await apiRequest('/managers', {
          method: 'POST',
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            phone: form.phone,
            password: form.password,
            assigned_property_ids: form.assigned_property_ids,
          }),
        })
        showToast('Manager account created')
      }
      setModalOpen(false)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'name', header: 'Manager', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-brand-700">{r.email}</p></div> },
    { key: 'phone', header: 'Phone' },
    {
      key: 'assigned_property_names',
      header: 'Assigned Buildings',
      render: (r) =>
        r.assigned_property_names?.length ? (
          <div className="flex flex-wrap gap-1">
            {r.assigned_property_names.map((n, i) => (
              <span key={i} className="px-2 py-0.5 rounded-full text-xs bg-brand-50 border border-brand-100 text-brand-950">
                {n}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-brand-400">None assigned</span>
        ),
    },
    { key: 'is_active', header: 'Status', render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => (
        <button onClick={() => openEdit(r)} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1">
          <Edit2 className="w-3.5 h-3.5" /> Manage
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Manager Management</h2>
          <p className="text-sm text-brand-700">Create wardens/managers and assign them to PG buildings.</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" />
          Add Manager
        </button>
      </div>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={managers} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Manager' : 'Create Manager'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Full Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
          </div>
          {!editing && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-950">Email</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-950">Initial Password</label>
                <input type="password" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" />
              </div>
            </>
          )}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Phone</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-brand-950">Assigned Buildings</label>
            <div className="space-y-2 max-h-40 overflow-y-auto p-3 rounded-xl bg-brand-50 border border-brand-100">
              {properties.map((p) => (
                <label key={p.id} className="flex items-center gap-2.5 text-sm text-brand-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.assigned_property_ids.includes(p.id)}
                    onChange={() => toggleProp(p.id)}
                    className="rounded border-brand-400 text-brand-700 focus:ring-brand-700"
                  />
                  <span>{p.name}</span>
                </label>
              ))}
            </div>
          </div>

          {editing && (
            <label className="flex items-center gap-2 text-sm text-brand-950">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Account Active
            </label>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Manager'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
