import { useCallback, useEffect, useState } from 'react'
import { BedDouble, Plus } from 'lucide-react'
import { apiRequest, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import Modal from '../../components/Modal'
import FilterBar from '../../components/FilterBar'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'

export default function RoomsPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    property_id: '',
    room_number: '',
    floor: 1,
    type: 'double',
    rent_amount: 9500,
  })

  const loadRooms = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/rooms${qs}`)
      setRooms(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    loadRooms()
  }, [loadRooms])

  useEffect(() => {
    if (selectedPropertyId) {
      setForm((f) => ({ ...f, property_id: selectedPropertyId }))
    } else if (properties.length && !form.property_id) {
      setForm((f) => ({ ...f, property_id: properties[0].id }))
    }
  }, [selectedPropertyId, properties, form.property_id])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/rooms', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          floor: Number(form.floor),
          rent_amount: Number(form.rent_amount),
        }),
      })
      showToast('Room created')
      setModalOpen(false)
      setForm((f) => ({ ...f, room_number: '' }))
      loadRooms()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleMarkVacant = async (roomId, bedNumber) => {
    try {
      await apiRequest(`/rooms/${roomId}/beds`, {
        method: 'PATCH',
        body: JSON.stringify({ bed_number: bedNumber, status: 'vacant' }),
      })
      showToast(`Bed ${bedNumber} marked vacant`)
      loadRooms()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const filtered = rooms.filter((r) => {
    const q = search.toLowerCase()
    return (
      r.room_number?.toLowerCase().includes(q) ||
      r.property_name?.toLowerCase().includes(q) ||
      r.type?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Rooms & Beds</h2>
          <p className="text-sm text-brand-700">Manage room inventory and real-time bed occupancy.</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          disabled={!properties.length}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Room
        </button>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search room number, building, or type..." />

      {loading ? (
        <LoadingState message="Loading rooms..." />
      ) : !filtered.length ? (
        <EmptyState title="No rooms found" description="Add a room to start tracking bed occupancy." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((room) => (
            <div key={room.id} className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 text-brand-700 flex items-center justify-center">
                    <BedDouble className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-brand-950">Room {room.room_number}</h3>
                    <p className="text-xs text-brand-700">
                      {room.property_name} • Floor {room.floor}
                    </p>
                  </div>
                </div>
                <StatusBadge status={room.vacant_beds > 0 ? 'vacant' : 'occupied'} label={`${room.occupied_beds}/${room.beds.length} Occupied`} />
              </div>

              <div className="flex items-center justify-between text-xs text-brand-700 bg-brand-50 rounded-xl px-3 py-2 border border-brand-100">
                <span className="capitalize font-medium">{room.type} Sharing</span>
                <span className="font-semibold text-brand-950">{formatINR(room.rent_amount)} / mo</span>
              </div>

              <div className="space-y-2">
                {room.beds.map((bed) => (
                  <div
                    key={bed.bed_number}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-brand-100 bg-white text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-brand-950 mr-2">{bed.bed_number}</span>
                      <span className="text-brand-700 truncate">
                        {bed.status === 'occupied' ? bed.student_name || 'Occupied' : 'Available'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={bed.status} />
                      {bed.status === 'occupied' && (
                        <button
                          onClick={() => handleMarkVacant(room.id, bed.bed_number)}
                          className="text-xs text-brand-700 hover:text-brand-950 underline"
                        >
                          Vacate
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Room">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Building</label>
            <select
              required
              value={form.property_id}
              onChange={(e) => setForm({ ...form, property_id: e.target.value })}
              className="input-field"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Room Number</label>
              <input
                required
                value={form.room_number}
                onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                placeholder="e.g. 301"
                className="input-field"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Floor</label>
              <input
                type="number"
                min={0}
                required
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Room Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="input-field"
              >
                <option value="single">Single (1 Bed)</option>
                <option value="double">Double (2 Beds)</option>
                <option value="triple">Triple (3 Beds)</option>
                <option value="quad">Quad (4 Beds)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Monthly Rent (INR)</label>
              <input
                type="number"
                min={1}
                required
                value={form.rent_amount}
                onChange={(e) => setForm({ ...form, rent_amount: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
