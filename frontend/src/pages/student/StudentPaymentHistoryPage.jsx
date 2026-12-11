import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { apiRequest, downloadProtectedFile, formatDateTime, formatINR } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function StudentPaymentHistoryPage() {
  const { showToast } = useToast()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/payments')
      .then((res) => setPayments(res.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const columns = [
    { key: 'receipt_number', header: 'Receipt #', render: (r) => <span className="font-mono text-xs font-semibold">{r.receipt_number}</span> },
    { key: 'billing_period', header: 'Rent Period' },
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
          <Download className="w-3.5 h-3.5" /> Download PDF
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Payment History</h2>
        <p className="text-sm text-brand-700">All your rent transactions and downloadable PDF receipts.</p>
      </div>
      {loading ? <LoadingState /> : <DataTable columns={columns} rows={payments} />}
    </div>
  )
}
