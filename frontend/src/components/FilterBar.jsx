import { Search } from 'lucide-react'

export default function FilterBar({ search, onSearchChange, searchPlaceholder = 'Search...', children }) {
  return (
    <div className="card p-4 flex flex-wrap items-center gap-3">
      {onSearchChange && (
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-brand-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="input-field pl-9"
          />
        </div>
      )}
      {children}
    </div>
  )
}
