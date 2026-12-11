import { useEffect, useState } from 'react'
import { Building2, Mail, Phone, ShieldAlert } from 'lucide-react'
import { apiRequest } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import LoadingState from '../../components/LoadingState'

export default function StudentEmergencyContactPage() {
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/dashboard/student')
      .then((res) => setData(res.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  if (loading || !data) return <LoadingState />

  const { property, emergency_contacts: ec } = data

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Emergency Contacts</h2>
        <p className="text-sm text-brand-700">Direct contact details for your PG building owner and wardens.</p>
      </div>

      {property && (
        <div className="card p-6 flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-brand-50 border border-brand-100 text-brand-700 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-brand-950">{property.name}</h3>
            <p className="text-sm text-brand-700">{property.address}, {property.city}</p>
            <p className="text-sm font-medium text-brand-950">Building Helpline: {property.contact_number}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ec?.owner && (
          <div className="card p-5 space-y-2">
            <div className="flex items-center gap-2 text-brand-700 text-xs font-semibold uppercase">
              <ShieldAlert className="w-4 h-4" /> PG Owner
            </div>
            <p className="text-base font-semibold text-brand-950">{ec.owner.name}</p>
            <p className="text-sm text-brand-700 flex items-center gap-2">
              <Phone className="w-4 h-4" /> {ec.owner.phone}
            </p>
            <p className="text-sm text-brand-700 flex items-center gap-2">
              <Mail className="w-4 h-4" /> {ec.owner.email}
            </p>
          </div>
        )}

        {(ec?.wardens || []).map((w, idx) => (
          <div key={idx} className="card p-5 space-y-2">
            <div className="flex items-center gap-2 text-brand-700 text-xs font-semibold uppercase">
              <ShieldAlert className="w-4 h-4" /> Building Warden
            </div>
            <p className="text-base font-semibold text-brand-950">{w.name}</p>
            <p className="text-sm text-brand-700 flex items-center gap-2">
              <Phone className="w-4 h-4" /> {w.phone}
            </p>
            <p className="text-sm text-brand-700 flex items-center gap-2">
              <Mail className="w-4 h-4" /> {w.email}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
