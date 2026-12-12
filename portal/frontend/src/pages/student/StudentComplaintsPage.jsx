import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../../api/client'
import { useToast } from '../../context/ToastContext'

const CATEGORIES = ['Wi-Fi', 'Plumbing', 'Electrical', 'Housekeeping', 'Food', 'Security', 'Other']

export default function StudentComplaintsPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ category: 'Plumbing', title: '', description: '' })
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await apiRequest('/complaints', { method: 'POST', body: JSON.stringify(form) })
      showToast('Complaint submitted successfully')
      navigate('/resident/complaint-status')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Submit a Complaint</h2>
        <p className="text-sm text-brand-700">Report maintenance, cleanliness, Wi-Fi, or room issues to your warden.</p>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-brand-950">Category</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-brand-950">Title</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Short summary of the issue"
            className="input-field"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-brand-950">Description</label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Provide room/floor details so the warden can resolve it quickly..."
            className="input-field"
          />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Submitting...' : 'Submit Complaint'}
        </button>
      </form>
    </div>
  )
}
