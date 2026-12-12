import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { apiRequest, formatDate } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function MaintenancePage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    property_id: '',
    title: '',
    description: '',
    priority: 'medium',
    assigned_to: '',
    due_date: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/maintenance${qs}`)
      setTasks(res.data || [])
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

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/maintenance', { method: 'POST', body: JSON.stringify(form) })
      showToast('Maintenance task created')
      setModalOpen(false)
      setForm((f) => ({ ...f, title: '', description: '', assigned_to: '' }))
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (id, status) => {
    try {
      await apiRequest(`/maintenance/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      showToast('Task status updated')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const columns = [
    { key: 'title', header: 'Task', render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-brand-700">{r.description}</p></div> },
    { key: 'property_name', header: 'Building' },
    { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'assigned_to', header: 'Assigned To', render: (r) => r.assigned_to || 'Unassigned' },
    { key: 'due_date', header: 'Due Date', render: (r) => formatDate(r.due_date) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Update',
      render: (r) => (
        <select
          value={r.status}
          onChange={(e) => updateStatus(r.id, e.target.value)}
          className="input-field py-1 text-xs w-32"
        >
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
        </select>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Maintenance Tasks</h2>
          <p className="text-sm text-brand-700">Create, assign, and track building repair work.</p>
        </div>
        <button onClick={() => setModalOpen(true)} disabled={!properties.length} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={tasks} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Maintenance Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Building</label>
              <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className="input-field">
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="input-field">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Task Title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Description</label>
            <textarea rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Assigned To</label>
              <input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Due Date</label>
              <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Create Task'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
