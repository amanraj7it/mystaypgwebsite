import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { apiRequest, formatDateTime } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'

export default function NoticesPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ property_id: '', title: '', body: '', priority: 'normal' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/notices${qs}`)
      setNotices(res.data || [])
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

  const handlePublish = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/notices', { method: 'POST', body: JSON.stringify(form) })
      showToast('Notice published')
      setModalOpen(false)
      setForm((f) => ({ ...f, title: '', body: '' }))
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/notices/${id}`, { method: 'DELETE' })
      showToast('Notice deleted')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Notices</h2>
          <p className="text-sm text-brand-700">Publish announcements to residents of your assigned buildings.</p>
        </div>
        <button onClick={() => setModalOpen(true)} disabled={!properties.length} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Publish Notice
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : !notices.length ? (
        <EmptyState title="No notices published" />
      ) : (
        <div className="space-y-4">
          {notices.map((n) => (
            <div key={n.id} className="card p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-brand-950">{n.title}</h3>
                    <StatusBadge status={n.priority} />
                  </div>
                  <p className="text-xs text-brand-700">
                    {n.property_name} • Posted by {n.posted_by_name} on {formatDateTime(n.created_at)}
                  </p>
                </div>
                <button onClick={() => handleDelete(n.id)} className="text-rose-700 hover:text-rose-900 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-brand-950">{n.body}</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish Announcement">
        <form onSubmit={handlePublish} className="space-y-4">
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
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Message</label>
            <textarea rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="input-field" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Publishing...' : 'Publish'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
