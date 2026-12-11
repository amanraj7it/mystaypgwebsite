import { Inbox } from 'lucide-react'

export default function EmptyState({ title = 'Nothing here yet', description = '' }) {
  return (
    <div className="card p-10 text-center space-y-2">
      <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 text-brand-700 flex items-center justify-center mx-auto">
        <Inbox className="w-6 h-6" />
      </div>
      <h4 className="text-base font-semibold text-brand-950">{title}</h4>
      {description && <p className="text-sm text-brand-700 max-w-md mx-auto">{description}</p>}
    </div>
  )
}
