const TONES = {
  // Paid / Success / Active / Resolved -> muted green on brand-50
  paid: 'bg-brand-50 text-emerald-800 border-emerald-700/20',
  success: 'bg-brand-50 text-emerald-800 border-emerald-700/20',
  active: 'bg-brand-50 text-emerald-800 border-emerald-700/20',
  approved: 'bg-brand-50 text-emerald-800 border-emerald-700/20',
  resolved: 'bg-brand-50 text-emerald-800 border-emerald-700/20',
  done: 'bg-brand-50 text-emerald-800 border-emerald-700/20',
  verified: 'bg-brand-50 text-emerald-800 border-emerald-700/20',
  vacant: 'bg-brand-50 text-emerald-800 border-emerald-700/20',

  // Pending / Partial / In Progress -> muted amber on brand-50
  pending: 'bg-brand-50 text-amber-800 border-amber-700/25',
  partial: 'bg-brand-50 text-amber-800 border-amber-700/25',
  in_progress: 'bg-brand-50 text-amber-800 border-amber-700/25',
  open: 'bg-brand-50 text-amber-800 border-amber-700/25',
  medium: 'bg-brand-50 text-amber-800 border-amber-700/25',
  normal: 'bg-brand-50 text-brand-700 border-brand-100',
  occupied: 'bg-brand-100 text-brand-950 border-brand-400/30',

  // Overdue / Rejected / Failed / Inactive / Urgent -> muted red on brand-50
  overdue: 'bg-brand-50 text-rose-800 border-rose-700/20',
  rejected: 'bg-brand-50 text-rose-800 border-rose-700/20',
  failed: 'bg-brand-50 text-rose-800 border-rose-700/20',
  inactive: 'bg-brand-50 text-rose-800 border-rose-700/20',
  checked_out: 'bg-brand-50 text-rose-800 border-rose-700/20',
  urgent: 'bg-brand-50 text-rose-800 border-rose-700/20',
  high: 'bg-brand-50 text-rose-800 border-rose-700/20',
  low: 'bg-brand-50 text-brand-700 border-brand-100',
}

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase()
  const cls = TONES[key] || 'bg-brand-50 text-brand-950 border-brand-100'
  const text = label || String(status || '').replace(/_/g, ' ')
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${cls}`}
    >
      {text}
    </span>
  )
}
