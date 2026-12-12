import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { apiRequest, formatDate } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function StudentLeavesPage() {
  const { showToast } = useToast()
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ from_date: '', to_date: '', reason: '' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest('/leaves')
      setLeaves(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/leaves', { method: 'POST', body: JSON.stringify(form) })
      showToast('Leave request submitted')
      setModalOpen(false)
      setForm({ from_date: '', to_date: '', reason: '' })
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'from_date', header: 'From', render: (r) => formatDate(r.from_date) },
    { key: 'to_date', header: 'To', render: (r) => formatDate(r.to_date) },
    { key: 'reason', header: 'Reason' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">My Leave Requests</h2>
          <p className="text-sm text-brand-700">Notify your warden when traveling outstation.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Apply for Leave
        </button>
      </div>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={leaves} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Apply for Leave">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">From Date</label>
              <input type="date" required value={form.from_date} onChange={(e) => setForm({ ...form, from_date: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">To Date</label>
              <input type="date" required value={form.to_date} onChange={(e) => setForm({ ...form, to_date: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Reason</label>
            <textarea rows={3} required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="input-field" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Submitting...' : 'Submit'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
