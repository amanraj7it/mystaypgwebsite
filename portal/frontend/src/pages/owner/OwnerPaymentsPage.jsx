import { useCallback, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { apiRequest, downloadProtectedFile, formatDateTime, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FilterBar from '../../components/FilterBar'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function OwnerPaymentsPage() {
  const { selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [method, setMethod] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedPropertyId) params.set('property_id', selectedPropertyId)
      if (method) params.set('method', method)
      if (fromDate) params.set('from_date', fromDate)
      if (toDate) params.set('to_date', toDate)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const res = await apiRequest(`/payments${qs}`)
      setPayments(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, method, fromDate, toDate, showToast])

  useEffect(() => {
    load()
  }, [load])

  const filtered = payments.filter((p) => {
    const q = search.toLowerCase()
    return (
      p.student_name?.toLowerCase().includes(q) ||
      p.receipt_number?.toLowerCase().includes(q) ||
      p.transaction_ref?.toLowerCase().includes(q)
    )
  })

  const columns = [
    { key: 'receipt_number', header: 'Receipt #', render: (r) => <span className="font-mono text-xs font-semibold">{r.receipt_number}</span> },
    { key: 'student_name', header: 'Resident' },
    { key: 'property_name', header: 'Building' },
    { key: 'billing_period', header: 'Period' },
    { key: 'amount', header: 'Amount', render: (r) => <span className="font-semibold">{formatINR(r.amount)}</span> },
    { key: 'method', header: 'Method', render: (r) => <span className="capitalize">{String(r.method).replace(/_/g, ' ')}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at', header: 'Date', render: (r) => formatDateTime(r.created_at) },
    {
      key: 'receipt',
      header: 'Receipt',
      render: (r) => (
        <button
          onClick={() =>
            downloadProtectedFile(`/payments/${r.id}/receipt`, `${r.receipt_number}.pdf`).catch((e) =>
              showToast(e.message, 'error'),
            )
          }
          className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
        >
          <Download className="w-3.5 h-3.5" /> PDF
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Payment Reports</h2>
        <p className="text-sm text-brand-700">All online UPI and offline payments across your PG portfolio.</p>
      </div>

      <FilterBar search={search} onSearchChange={setSearch} searchPlaceholder="Search resident, receipt #, or reference...">
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="input-field w-40">
          <option value="">All Methods</option>
          <option value="upi_online">UPI Online</option>
          <option value="cash">Cash</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="upi_manual">UPI Manual</option>
        </select>
        <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="input-field w-40" />
        <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="input-field w-40" />
      </FilterBar>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={filtered} />}
    </div>
  )
}
