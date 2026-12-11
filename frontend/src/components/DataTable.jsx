import { useMemo, useState } from 'react'
import Pagination from './Pagination'
import EmptyState from './EmptyState'

export default function DataTable({
  columns,
  rows = [],
  pageSize = 10,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or adding a new entry.',
}) {
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const safePage = Math.min(page, totalPages)

  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return rows.slice(start, start + pageSize)
  }, [rows, safePage, pageSize])

  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-brand-50 border-b border-brand-100">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-brand-950 whitespace-nowrap"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-100 text-sm">
            {pageRows.map((row, idx) => (
              <tr
                key={row.id || row._id || idx}
                className={idx % 2 === 1 ? 'bg-brand-50/40 hover:bg-brand-50' : 'bg-white hover:bg-brand-50'}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-brand-950 align-middle">
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
