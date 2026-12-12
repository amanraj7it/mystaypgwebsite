import { useCallback, useEffect, useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { apiRequest, downloadProtectedFile, formatDateTime, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function OfflinePaymentsPage() {
  const { selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()

  const [payments, setPayments] = useState([])
  const [unpaidInvoices, setUnpaidInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    invoice_id: '',
    amount: '',
    method: 'cash',
    transaction_ref: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const [payRes, invRes] = await Promise.all([
        apiRequest(`/payments${qs}`),
        apiRequest(`/invoices${qs}`),
      ])
      setPayments(payRes.data || [])
      setUnpaidInvoices((invRes.data || []).filter((i) => i.status !== 'paid'))
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  const openModal = () => {
    const first = unpaidInvoices[0]
    setForm({
      invoice_id: first?.id || '',
      amount: first?.balance_due || '',
      method: 'cash',
      transaction_ref: '',
    })
    setModalOpen(true)
  }

  const handleInvoicePick = (id) => {
    const inv = unpaidInvoices.find((i) => i.id === id)
    setForm((f) => ({ ...f, invoice_id: id, amount: inv ? inv.balance_due : '' }))
  }

  const handleRecord = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/payments/offline', {
        method: 'POST',
        body: JSON.stringify({
          invoice_id: form.invoice_id,
          amount: Number(form.amount),
          method: form.method,
          transaction_ref: form.transaction_ref || null,
        }),
      })
      showToast('Offline payment recorded and receipt generated')
      setModalOpen(false)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'receipt_number', header: 'Receipt #', render: (r) => <span className="font-mono text-xs font-semibold">{r.receipt_number}</span> },
    { key: 'student_name', header: 'Resident' },
    { key: 'property_name', header: 'Building' },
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Offline Payments</h2>
          <p className="text-sm text-brand-700">Record cash, bank transfer, or manual UPI payments and issue receipts.</p>
        </div>
        <button onClick={openModal} disabled={!unpaidInvoices.length} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Record Payment
        </button>
      </div>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={payments} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Offline Payment">
        <form onSubmit={handleRecord} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Pending Invoice</label>
            <select required value={form.invoice_id} onChange={(e) => handleInvoicePick(e.target.value)} className="input-field">
              {unpaidInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.student_name} — {String(inv.month).padStart(2, '0')}/{inv.year} (Due: {formatINR(inv.balance_due)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Amount (INR)</label>
              <input type="number" min={1} step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input-field" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Payment Method</label>
              <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="input-field">
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi_manual">UPI (Manual)</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-brand-950">Reference / Notes (Optional)</label>
            <input value={form.transaction_ref} onChange={(e) => setForm({ ...form, transaction_ref: e.target.value })} placeholder="UTR or cash voucher number" className="input-field" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Recording...' : 'Record & Generate Receipt'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
