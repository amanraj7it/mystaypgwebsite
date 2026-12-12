import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest, formatDate, formatINR } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function StudentRentPage() {
  const { showToast } = useToast()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/invoices')
      .then((res) => setInvoices(res.data || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const columns = [
    { key: 'period', header: 'Month / Year', render: (r) => `${String(r.month).padStart(2, '0')}/${r.year}` },
    { key: 'due_date', header: 'Due Date', render: (r) => formatDate(r.due_date) },
    { key: 'amount', header: 'Amount', render: (r) => formatINR(r.amount) },
    { key: 'paid_amount', header: 'Paid', render: (r) => formatINR(r.paid_amount) },
    { key: 'balance_due', header: 'Balance Due', render: (r) => <span className="font-semibold">{formatINR(r.balance_due)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'action',
      header: 'Action',
      render: (r) =>
        r.status !== 'paid' ? (
          <Link to="/resident/payments" className="btn-primary text-xs py-1.5 px-3 inline-block">
            Pay Now
          </Link>
        ) : (
          <span className="text-xs text-brand-700 font-medium">Settled</span>
        ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">My Rent Invoices</h2>
        <p className="text-sm text-brand-700">View your monthly rent status and due dates.</p>
      </div>
      {loading ? <LoadingState /> : <DataTable columns={columns} rows={invoices} />}
    </div>
  )
}
