export default function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="card p-10 flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 rounded-full border-4 border-brand-100 border-t-brand-700 animate-spin" />
      <p className="text-sm text-brand-700">{message}</p>
    </div>
  )
}
