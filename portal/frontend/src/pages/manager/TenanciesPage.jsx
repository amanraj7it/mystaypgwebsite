import { useCallback, useEffect, useState } from 'react'
import { KeyRound, LogOut } from 'lucide-react'
import { apiRequest, formatDate, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function TenanciesPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [tenancies, setTenancies] = useState([])
  const [students, setStudents] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [checkingOut, setCheckingOut] = useState(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    property_id: '',
    student_id: '',
    room_id: '',
    bed_id: '',
    check_in_date: new Date().toISOString().slice(0, 10),
    monthly_rent: '',
    security_deposit: 0,
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const [tenRes, stuRes, rmRes] = await Promise.all([
        apiRequest(`/tenancies${qs}`),
        apiRequest(`/students${qs}`),
        apiRequest(`/rooms${qs}`),
      ])
      setTenancies(tenRes.data || [])
      setStudents(stuRes.data || [])
      setRooms(rmRes.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  const availableStudents = students.filter((s) => s.is_active && !s.active_tenancy)
  const scopedRooms = rooms.filter((r) => !form.property_id || r.property_id === form.property_id)
  const selectedRoom = scopedRooms.find((r) => r.id === form.room_id)
  const vacantBeds = (selectedRoom?.beds || []).filter((b) => b.status === 'vacant')

  const openCheckIn = () => {
    const pid = selectedPropertyId || properties[0]?.id || ''
    setForm({
      property_id: pid,
      student_id: availableStudents[0]?.id || '',
      room_id: '',
      bed_id: '',
      check_in_date: new Date().toISOString().slice(0, 10),
      monthly_rent: '',
      security_deposit: 0,
    })
    setCheckInOpen(true)
  }

  const handleRoomChange = (roomId) => {
    const rm = rooms.find((r) => r.id === roomId)
    const firstVacant = rm?.beds?.find((b) => b.status === 'vacant')?.bed_number || ''
    setForm((f) => ({
      ...f,
      room_id: roomId,
      bed_id: firstVacant,
      monthly_rent: rm ? rm.rent_amount : f.monthly_rent,
      security_deposit: rm ? rm.rent_amount * 2 : f.security_deposit,
    }))
  }

  const handleCheckIn = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/tenancies/check-in', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          monthly_rent: Number(form.monthly_rent),
          security_deposit: Number(form.security_deposit),
        }),
      })
      showToast('Resident checked in successfully')
      setCheckInOpen(false)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleCheckOut = async () => {
    if (!checkingOut) return
    setSaving(true)
    try {
      const res = await apiRequest(`/tenancies/${checkingOut.id}/check-out`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
      const dues = res.data?.final_dues || 0
      showToast(`Checked out ${checkingOut.student_name}. Pending dues: ${formatINR(dues)}`)
      setCheckingOut(null)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'student_name', header: 'Resident', render: (r) => <div><p className="font-medium">{r.student_name}</p><p className="text-xs text-brand-700">{r.student_phone}</p></div> },
    { key: 'property_name', header: 'Building' },
    { key: 'room_number', header: 'Room / Bed', render: (r) => `Room ${r.room_number} (${r.bed_id})` },
    { key: 'monthly_rent', header: 'Rent', render: (r) => formatINR(r.monthly_rent) },
    { key: 'security_deposit', header: 'Deposit', render: (r) => formatINR(r.security_deposit) },
    { key: 'check_in_date', header: 'Check-In', render: (r) => formatDate(r.check_in_date) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) =>
        r.status === 'active' ? (
          <button onClick={() => setCheckingOut(r)} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1">
            <LogOut className="w-3.5 h-3.5" /> Check-Out
          </button>
        ) : (
          <span className="text-xs text-brand-400">Closed {formatDate(r.check_out_date)}</span>
        ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Check-in / Check-out</h2>
          <p className="text-sm text-brand-700">Assign rooms/beds on check-in and release beds on check-out.</p>
        </div>
        <button onClick={openCheckIn} className="btn-primary flex items-center gap-2 text-sm">
          <KeyRound className="w-4 h-4" /> New Check-In
        </button>
      </div>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={tenancies} />}

      <Modal open={checkInOpen} onClose={() => setCheckInOpen(false)} title="Check-In Resident">
        <form onSubmit={handleCheckIn} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Building</label>
            <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value, room_id: '', bed_id: '' })} className="input-field">
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Resident (Without Active Stay)</label>
            <select required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="input-field">
              <option value="">Select resident...</option>
              {availableStudents.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Room</label>
              <select required value={form.room_id} onChange={(e) => handleRoomChange(e.target.value)} className="input-field">
                <option value="">Select room...</option>
                {scopedRooms
                  .filter((r) => r.vacant_beds > 0)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      Room {r.room_number} ({r.vacant_beds} vacant)
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Bed</label>
              <select required value={form.bed_id} onChange={(e) => setForm({ ...form, bed_id: e.target.value })} className="input-field">
                <option value="">Select bed...</option>
                {vacantBeds.map((b) => (
                  <option key={b.bed_number} value={b.bed_number}>{b.bed_number}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Check-In Date</label>
              <input type="date" required value={form.check_in_date} onChange={(e) => setForm({ ...form, check_in_date: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Monthly Rent</label>
              <input type="number" min={1} required value={form.monthly_rent} onChange={(e) => setForm({ ...form, monthly_rent: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Deposit</label>
              <input type="number" min={0} required value={form.security_deposit} onChange={(e) => setForm({ ...form, security_deposit: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCheckInOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Checking In...' : 'Confirm Check-In'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(checkingOut)}
        onClose={() => setCheckingOut(null)}
        onConfirm={handleCheckOut}
        loading={saving}
        title="Check-Out Resident"
        message={`Check out ${checkingOut?.student_name} from Room ${checkingOut?.room_number} (${checkingOut?.bed_id}) and free the bed?`}
        confirmText="Confirm Check-Out"
      />
    </div>
  )
}
