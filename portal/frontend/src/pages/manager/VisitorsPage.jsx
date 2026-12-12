import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { apiRequest, formatDateTime } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function VisitorsPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [visitors, setVisitors] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    property_id: '',
    student_id: '',
    visitor_name: '',
    relation: '',
    phone: '',
    purpose: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const [vRes, sRes] = await Promise.all([
        apiRequest(`/visitors${qs}`),
        apiRequest(`/students${qs}`),
      ])
      setVisitors(vRes.data || [])
      setStudents(sRes.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  const openModal = () => {
    setForm({
      property_id: selectedPropertyId || properties[0]?.id || '',
      student_id: students[0]?.id || '',
      visitor_name: '',
      relation: '',
      phone: '',
      purpose: '',
    })
    setModalOpen(true)
  }

  const handleLog = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/visitors', { method: 'POST', body: JSON.stringify(form) })
      showToast('Visitor entry logged')
      setModalOpen(false)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const markOut = async (id) => {
    try {
      await apiRequest(`/visitors/${id}/checkout`, { method: 'PATCH' })
      showToast('Visitor out-time recorded')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const columns = [
    { key: 'visitor_name', header: 'Visitor', render: (r) => <div><p className="font-medium">{r.visitor_name}</p><p className="text-xs text-brand-700">{r.relation} • {r.phone}</p></div> },
    { key: 'student_name', header: 'Visiting Resident' },
    { key: 'property_name', header: 'Building' },
    { key: 'purpose', header: 'Purpose' },
    { key: 'in_time', header: 'In Time', render: (r) => formatDateTime(r.in_time) },
    {
      key: 'out_time',
      header: 'Out Time',
      render: (r) =>
        r.out_time ? (
          formatDateTime(r.out_time)
        ) : (
          <div className="flex items-center gap-2">
            <StatusBadge status="in_progress" label="Inside" />
            <button onClick={() => markOut(r.id)} className="text-xs text-brand-700 underline">
              Mark Out
            </button>
          </div>
        ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Visitor Records</h2>
          <p className="text-sm text-brand-700">Track guest check-ins and out-times across assigned buildings.</p>
        </div>
        <button onClick={openModal} disabled={!students.length} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Log Visitor
        </button>
      </div>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={visitors} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Visitor Entry">
        <form onSubmit={handleLog} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Building</label>
            <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className="input-field">
              {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Visiting Resident</label>
            <select required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="input-field">
              {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Visitor Name</label>
              <input required value={form.visitor_name} onChange={(e) => setForm({ ...form, visitor_name: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Relation</label>
              <input required value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="Father, Friend..." className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Phone</label>
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Purpose</label>
              <input required value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Log Visitor'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
