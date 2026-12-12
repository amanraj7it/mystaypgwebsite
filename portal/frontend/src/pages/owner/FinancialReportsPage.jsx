import { useCallback, useEffect, useState } from 'react'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { apiRequest, downloadProtectedFile, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import LoadingState from '../../components/LoadingState'

export default function FinancialReportsPage() {
  const { selectedPropertyId, selectedProperty } = usePropertyScope()
  const { showToast } = useToast()
  const [pnl, setPnl] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/reports/pnl${qs}`)
      setPnl(res.data)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Financial Reports</h2>
          <p className="text-sm text-brand-700">
            Export PDF and Excel financial statements ({selectedProperty ? selectedProperty.name : 'All Buildings'}).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() =>
              downloadProtectedFile(`/reports/export/pdf${qs}`, 'stayease_financial_report.pdf').catch((e) =>
                showToast(e.message, 'error'),
              )
            }
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <FileText className="w-4 h-4" /> Download PDF
          </button>
          <button
            onClick={() =>
              downloadProtectedFile(`/reports/export/excel${qs}`, 'stayease_financial_report.xlsx').catch((e) =>
                showToast(e.message, 'error'),
              )
            }
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <FileSpreadsheet className="w-4 h-4" /> Download Excel
          </button>
        </div>
      </div>

      {loading || !pnl ? (
        <LoadingState />
      ) : (
        <div className="space-y-6">
          <div className="card p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
              <p className="text-xs text-brand-700 font-medium">Total Revenue</p>
              <p className="text-2xl font-semibold text-brand-950 mt-1">{formatINR(pnl.summary.total_revenue)}</p>
            </div>
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
              <p className="text-xs text-brand-700 font-medium">Total Expenses</p>
              <p className="text-2xl font-semibold text-brand-950 mt-1">{formatINR(pnl.summary.total_expenses)}</p>
            </div>
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
              <p className="text-xs text-brand-700 font-medium">Net P&L</p>
              <p className="text-2xl font-semibold text-brand-950 mt-1">{formatINR(pnl.summary.net_profit)}</p>
            </div>
          </div>

          <DataTable
            columns={[
              { key: 'property_name', header: 'Building' },
              { key: 'revenue', header: 'Revenue', render: (r) => formatINR(r.revenue) },
              { key: 'expenses', header: 'Expenses', render: (r) => formatINR(r.expenses) },
              { key: 'profit', header: 'Net Profit', render: (r) => <span className="font-semibold">{formatINR(r.profit)}</span> },
            ]}
            rows={pnl.by_property}
          />
        </div>
      )}
    </div>
  )
}
