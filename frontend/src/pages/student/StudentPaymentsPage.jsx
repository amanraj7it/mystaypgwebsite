import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, CreditCard, Download, Smartphone } from 'lucide-react'
import { apiRequest, downloadProtectedFile, formatDate, formatINR } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'
import EmptyState from '../../components/EmptyState'
import Modal from '../../components/Modal'

export default function StudentPaymentsPage() {
  const { showToast } = useToast()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeOrder, setActiveOrder] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [lastPayment, setLastPayment] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest('/invoices')
      setInvoices((res.data || []).filter((i) => i.status !== 'paid'))
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  const startPay = async (inv) => {
    setProcessing(true)
    try {
      const res = await apiRequest('/payments/online/create-order', {
        method: 'POST',
        body: JSON.stringify({ invoice_id: inv.id, amount: inv.balance_due }),
      })
      setActiveOrder({ ...res.data, invoice: inv })
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setProcessing(false)
    }
  }

  const confirmSandboxPayment = async () => {
    if (!activeOrder) return
    setProcessing(true)
    try {
      const res = await apiRequest('/payments/online/verify', {
        method: 'POST',
        body: JSON.stringify({
          invoice_id: activeOrder.invoice_id,
          order_id: activeOrder.order_id,
          payment_id: activeOrder.test_payment_id,
          signature: activeOrder.test_signature,
          amount: activeOrder.amount,
        }),
      })
      setLastPayment(res.data)
      setActiveOrder(null)
      showToast('UPI Payment successful! Receipt generated.')
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">Pay Rent Online (UPI)</h2>
        <p className="text-sm text-brand-700">Settle pending rent invoices securely via UPI and download your receipt.</p>
      </div>

      {lastPayment && (
        <div className="card p-5 border-emerald-700/25 bg-brand-50 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-brand-950">
                Payment Successful — {lastPayment.receipt_number}
              </p>
              <p className="text-xs text-brand-700">
                Paid {formatINR(lastPayment.amount)} via UPI Online
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              downloadProtectedFile(`/payments/${lastPayment.id}/receipt`, `${lastPayment.receipt_number}.pdf`).catch((e) =>
                showToast(e.message, 'error'),
              )
            }
            className="btn-primary text-sm flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Download Receipt PDF
          </button>
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : !invoices.length ? (
        <EmptyState title="All rent invoices are paid!" description="You have no pending dues right now." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {invoices.map((inv) => (
            <div key={inv.id} className="card p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-brand-950">
                    Rent — {String(inv.month).padStart(2, '0')}/{inv.year}
                  </h3>
                  <p className="text-xs text-brand-700">Due Date: {formatDate(inv.due_date)}</p>
                </div>
                <StatusBadge status={inv.status} />
              </div>

              <div className="rounded-xl bg-brand-50 border border-brand-100 p-4 flex items-center justify-between">
                <span className="text-xs text-brand-700">Balance Payable</span>
                <span className="text-xl font-semibold text-brand-950">{formatINR(inv.balance_due)}</span>
              </div>

              <button
                onClick={() => startPay(inv)}
                disabled={processing}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                Pay {formatINR(inv.balance_due)} via UPI
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(activeOrder)} onClose={() => setActiveOrder(null)} title="UPI Payment Gateway (Test Mode)">
        {activeOrder && (
          <div className="space-y-4">
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-brand-950 font-semibold">
                <Smartphone className="w-4 h-4 text-brand-700" />
                <span>StayEase Razorpay Test Checkout</span>
              </div>
              <p className="text-xs text-brand-700">Order ID: {activeOrder.order_id}</p>
              <p className="text-lg font-semibold text-brand-950">Amount: {formatINR(activeOrder.amount)}</p>
            </div>
            <p className="text-xs text-brand-700">
              Test mode is active. Confirm below to simulate an authorized UPI payment and verify HMAC signature on the server.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setActiveOrder(null)} className="btn-secondary">Cancel</button>
              <button onClick={confirmSandboxPayment} disabled={processing} className="btn-primary">
                {processing ? 'Verifying...' : 'Confirm UPI Payment'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
