export default function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="card p-5 flex items-start justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-700">{title}</p>
        <p className="text-2xl font-semibold text-brand-950 truncate">{value}</p>
        {subtitle && <p className="text-xs text-brand-400 truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className="w-11 h-11 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700 shrink-0">
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  )
}
