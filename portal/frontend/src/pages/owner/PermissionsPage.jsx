import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'

const PERM_LABELS = {
  can_manage_students: 'Manage Residents & Tenancies',
  can_manage_rooms: 'Manage Rooms & Beds',
  can_manage_rent: 'Generate & View Rent Invoices',
  can_record_payments: 'Record Offline Payments',
  can_manage_complaints: 'Manage Complaints',
  can_manage_food: 'Manage Food Menu',
  can_manage_notices: 'Publish Notices',
  can_manage_visitors: 'Log Visitor Records',
  can_manage_leaves: 'Approve / Reject Leaves',
  can_manage_maintenance: 'Manage Maintenance Tasks',
  can_view_reports: 'View & Export Reports',
}

export default function PermissionsPage() {
  const { showToast } = useToast()
  const [managers, setManagers] = useState([])
  const [loading, setLoading] = useState(true)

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

  const handleToggle = async (manager, key, value) => {
    const updatedPerms = { ...(manager.permissions || {}), [key]: value }
    try {
      await apiRequest(`/managers/${manager.id}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: updatedPerms }),
      })
      setManagers((prev) =>
        prev.map((m) => (m.id === manager.id ? { ...m, permissions: updatedPerms } : m)),
      )
      showToast(`Updated permission for ${manager.name}`)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Manager Permissions</h2>
        <p className="text-sm text-brand-700">Control operational capabilities per manager/warden.</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : !managers.length ? (
        <EmptyState title="No managers found" description="Create a manager first under Manager Management." />
      ) : (
        <div className="space-y-5">
          {managers.map((m) => (
            <div key={m.id} className="card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-100 pb-3">
                <div>
                  <h3 className="text-base font-semibold text-brand-950">{m.name}</h3>
                  <p className="text-xs text-brand-700">
                    {m.email} • Buildings: {m.assigned_property_names?.join(', ') || 'None'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(PERM_LABELS).map(([key, label]) => {
                  const checked = m.permissions?.[key] !== false
                  return (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-brand-50 border border-brand-100 text-sm cursor-pointer"
                    >
                      <span className="text-brand-950 font-medium">{label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => handleToggle(m, key, e.target.checked)}
                        className="w-4 h-4 accent-brand-700"
                      />
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
