import { useState } from 'react'
import { apiRequest } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export default function StudentProfilePage() {
  const { user, setUser } = useAuth()
  const { showToast } = useToast()

  const [phone, setPhone] = useState(user?.phone || '')
  const [photoUrl, setPhotoUrl] = useState(user?.photo_url || '')
  const [ecName, setEcName] = useState(user?.emergency_contact?.name || '')
  const [ecRelation, setEcRelation] = useState(user?.emergency_contact?.relation || '')
  const [ecPhone, setEcPhone] = useState(user?.emergency_contact?.phone || '')
  const [saving, setSaving] = useState(false)

  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' })
  const [changingPw, setChangingPw] = useState(false)

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await apiRequest('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          phone,
          photo_url: photoUrl,
          emergency_contact: { name: ecName, relation: ecRelation, phone: ecPhone },
        }),
      })
      setUser(res.data)
      showToast('Profile updated')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setChangingPw(true)
    try {
      await apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(pwForm) })
      showToast('Password updated')
      setPwForm({ current_password: '', new_password: '' })
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setChangingPw(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">My Profile</h2>
        <p className="text-sm text-brand-700">Update your contact details and emergency guardian info.</p>
      </div>

      <form onSubmit={handleSaveProfile} className="card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Name (Read-only)</label>
            <input disabled value={user?.name || ''} className="input-field opacity-70" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Email (Read-only)</label>
            <input disabled value={user?.email || ''} className="input-field opacity-70" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Phone Number</label>
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Photo URL</label>
            <input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://..." className="input-field" />
          </div>
        </div>

        <div className="pt-2 border-t border-brand-100 space-y-3">
          <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide">Guardian / Emergency Contact</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input value={ecName} onChange={(e) => setEcName(e.target.value)} placeholder="Contact Name" className="input-field" />
            <input value={ecRelation} onChange={(e) => setEcRelation(e.target.value)} placeholder="Relation" className="input-field" />
            <input value={ecPhone} onChange={(e) => setEcPhone(e.target.value)} placeholder="Phone" className="input-field" />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="card p-6 space-y-4">
        <h3 className="text-base font-semibold text-brand-950">Change Password</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            value={pwForm.current_password}
            onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
            placeholder="Current Password"
            className="input-field"
          />
          <input
            type="password"
            minLength={6}
            required
            value={pwForm.new_password}
            onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
            placeholder="New Password"
            className="input-field"
          />
        </div>
        <button type="submit" disabled={changingPw} className="btn-secondary">
          {changingPw ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  )
}
