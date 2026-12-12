import { useCallback, useEffect, useState } from 'react'
import { apiRequest, formatDateTime } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FilterBar from '../../components/FilterBar'
import StatusBadge from '../../components/StatusBadge'
import Modal from '../../components/Modal'
import LoadingState from '../../components/LoadingState'

export default function ComplaintsManagePage() {
  const { selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ status: 'in_progress', assigned_to: '', resolution_notes: '' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedPropertyId) params.set('property_id', selectedPropertyId)
      if (statusFilter) params.set('status', statusFilter)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const res = await apiRequest(`/complaints${qs}`)
      setItems(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, statusFilter, showToast])

  useEffect(() => {
    load()
  }, [load])

  const openManage = (row) => {
    setEditing(row)
    setForm({
      status: row.status || 'pending',
      assigned_to: row.assigned_to || '',
      resolution_notes: row.resolution_notes || '',
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest(`/complaints/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify(form),
      })
      showToast('Complaint updated')
      setEditing(null)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const filtered = items.filter((c) => {
    const q = search.toLowerCase()
    return (
      c.title?.toLowerCase().includes(q) ||
      c.student_name?.toLowerCase().includes(q) ||
      c.category?.toLowerCase().includes(q)
    )
  })

  const columns = [
    { key: 'title', header: 'Issue', render: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-brand-700">{r.category}</p></div> },
    { key: 'student_name', header: 'Resident' },
    { key: 'property_name', header: 'Building' },
    { key: 'assigned_to', header: 'Assigned To', render: (r) => r.assigned_to || 'Unassigned' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at', header: 'Logged', render: (r) => formatDateTime(r.created_at) },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => (
        <button onClick={() => openManage(r)} className="btn-secondary text-xs py-1.5 px-3">
          Update
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Complaints Management</h2>
        <p className="text-sm text-brand-700">Review, assign, and resolve resident complaints.</p>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search issue, category, or resident...">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-44"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </FilterBar>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={filtered} />}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Update Complaint">
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-3 text-xs space-y-1">
              <p className="font-semibold text-brand-950">{editing.title}</p>
              <p className="text-brand-700">{editing.description}</p>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Assign To</label>
              <input
                value={form.assigned_to}
                onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                placeholder="Technician or warden name"
                className="input-field"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Resolution Notes</label>
              <textarea
                rows={3}
                value={form.resolution_notes}
                onChange={(e) => setForm({ ...form, resolution_notes: e.target.value })}
                placeholder="Describe action taken..."
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Updating...' : 'Save Update'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
