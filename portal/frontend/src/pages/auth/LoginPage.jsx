import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Building2, Lock, Mail } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const WEBSITE_URL = import.meta.env.VITE_WEBSITE_URL || 'http://localhost:5174'

const DEMO_ACCOUNTS = [
  { label: 'Owner', email: 'owner@stayease.com', password: 'ChangeMe@123' },
  { label: 'Manager (Sea Breeze)', email: 'manager1@stayease.com', password: 'Manager@123' },
  { label: 'Resident 1', email: 'student1@stayease.com', password: 'Student@123' },
]

export default function LoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const loggedUser = await login(email, password)
      showToast(`Signed in as ${loggedUser.name}`)
      if (loggedUser.role === 'owner') navigate('/owner', { replace: true })
      else if (loggedUser.role === 'manager') navigate('/manager', { replace: true })
      else navigate('/resident', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid credentials')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5EBFA] via-[#E7DBEF] to-[#A56ABD] flex items-center justify-center p-4 sm:p-6">
      <div className="card max-w-md w-full p-8 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-950 to-brand-700 text-white flex items-center justify-center shadow-lg">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-brand-950">MyStayPG · StayEase</h1>
            <p className="text-sm text-brand-700">Semmancheri OMR · PG Management Portal</p>
          </div>
        </div>

        <a href={WEBSITE_URL} className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:text-brand-950">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to MyStayPG Website
        </a>

        {error && (
          <div className="rounded-xl bg-brand-50 border border-rose-700/25 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-brand-950 uppercase tracking-wide">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-brand-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@stayease.com"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-brand-950 uppercase tracking-wide">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? 'Signing in...' : 'Sign In to StayEase'}
          </button>
        </form>

        <div className="pt-4 border-t border-brand-100 space-y-2.5">
          <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide">
            Quick Fill Demo Accounts
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email)
                  setPassword(acc.password)
                }}
                className="btn-secondary text-xs py-2 px-2.5 text-center"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
