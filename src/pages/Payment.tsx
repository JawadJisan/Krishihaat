// SSLCommerz flow for the demo. The Gateway page imitates the SSLCommerz sandbox page; in the students' project
// the server calls the real sandbox init API and validates the payment with val_id.
import { useState } from 'react';
import { motion } from 'framer-motion';
import * as api from '../lib/api';
import { errMsg, fmtDate, go, money, useLoad, useToast } from '../lib/app';
import { Badge, Button, Skeleton } from '../components/ui';
import NotFound from './NotFound';

const METHODS = [
  { id: 'bKash', group: 'Mobile banking' }, { id: 'Nagad', group: 'Mobile banking' }, { id: 'Rocket', group: 'Mobile banking' },
  { id: 'VISA', group: 'Card' }, { id: 'MASTERCARD', group: 'Card' },
];

export function Gateway({ tranId }: { tranId: string }) {
  const { data: o, error, loading } = useLoad(() => api.gatewaySession(tranId), [tranId]);
  const toast = useToast();
  const [method, setMethod] = useState('bKash');
  const [busy, setBusy] = useState<null | 'success' | 'fail' | 'cancel'>(null);
  if (error) return <NotFound title="Payment session not found" body="Start the order again from the batch page." />;
  if (loading || !o) return <div className="mx-auto max-w-3xl p-10"><Skeleton className="h-96" /></div>;
  if (o.status !== 'pending') { go(o.status === 'failed' ? `payment-fail-${tranId}` : `payment-success-${tranId}`); return null; }
  const finish = async (r: 'success' | 'fail' | 'cancel') => {
    setBusy(r);
    try { const res = await api.gatewayResult(tranId, r, method); go(res.route); }
    catch (x) { toast('error', errMsg(x)); setBusy(null); }
  };
  return (
    <div className="min-h-screen bg-[#EEF2F6] px-4 py-10">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B5394] px-6 py-4 text-white">
          <div><p className="text-lg font-semibold">Secure payment</p><p className="text-xs text-blue-100">SSLCommerz sandbox (simulated for this demo)</p></div>
          <span className="rounded bg-amber-300 px-2 py-0.5 text-xs font-bold text-slate-900">SANDBOX</span>
        </div>
        <div className="grid md:grid-cols-[1fr_1.3fr]">
          <div className="border-b border-slate-200 bg-slate-50 p-6 md:border-b-0 md:border-r">
            <p className="text-sm text-slate-500">Merchant</p><p className="font-semibold text-slate-900">KrishiHaat</p>
            <p className="mt-4 text-sm text-slate-500">Order</p><p className="font-semibold text-slate-900">{o.batchTitle}</p>
            <p className="text-sm text-slate-600">{o.quantityKg} kg × {money(o.pricePerKg)} + {money(o.deliveryCharge)} delivery</p>
            <p className="mt-4 text-sm text-slate-500">Transaction ID</p><p className="break-all font-mono text-xs text-slate-800">{o.tranId}</p>
            <div className="mt-6 rounded-xl bg-white p-4 ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">Amount to pay</p><p className="text-3xl font-bold text-slate-900 tnum">{money(o.totalAmount)}</p><p className="text-xs text-slate-500">BDT</p>
            </div>
          </div>
          <div className="p-6">
            <p className="text-sm font-semibold text-slate-900">Choose a payment method</p>
            {['Mobile banking', 'Card'].map(g => (
              <div key={g} className="mt-4">
                <p className="text-xs font-medium text-slate-500">{g}</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {METHODS.filter(m => m.group === g).map(m => (
                    <button key={m.id} onClick={() => setMethod(m.id)} aria-pressed={method === m.id}
                      className={`h-12 rounded-lg border text-sm font-semibold transition ${method === m.id ? 'border-[#0B5394] bg-blue-50 text-[#0B5394] ring-2 ring-[#0B5394]/20' : 'border-slate-200 text-slate-700 hover:border-slate-400'}`}>{m.id}</button>
                  ))}
                </div>
              </div>
            ))}
            <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Sandbox mode: no real money moves. Use the buttons below to see each result the server handles.</p>
            <button onClick={() => finish('success')} disabled={!!busy} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0B5394] font-semibold text-white hover:bg-[#09457a] disabled:opacity-60">
              {busy === 'success' && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-r-transparent" />}
              {busy === 'success' ? 'Validating payment…' : `Pay ${money(o.totalAmount)} with ${method}`}
            </button>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => finish('fail')} disabled={!!busy} className="h-10 rounded-lg border border-red-200 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">{busy === 'fail' ? 'Processing…' : 'Simulate a failure'}</button>
              <button onClick={() => finish('cancel')} disabled={!!busy} className="h-10 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{busy === 'cancel' ? 'Processing…' : 'Cancel payment'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaymentSuccess({ tranId }: { tranId: string }) {
  const { data: o, error, loading } = useLoad(() => api.orderByTran(tranId), [tranId]);
  if (loading) return <div className="mx-auto max-w-lg px-4 py-24"><Skeleton className="h-80" /></div>;
  if (error || !o) return <NotFound title="We could not find this payment" body={error?.message || 'Check My Orders for the latest status.'} />;
  const refund = o.paymentStatus === 'refund_pending';
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-[32px] bg-white p-8 text-center ring-1 ring-line">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.15 }} className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${refund ? 'bg-shorshe-100' : 'bg-dhan-50'}`}>
          {refund
            ? <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#C48C08" strokeWidth="2.5" aria-hidden><path d="M12 8v5M12 16.5v.5" /><circle cx="12" cy="12" r="9" /></svg>
            : <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2F5D2B" strokeWidth="3" aria-hidden><path d="M5 12l5 5 9-10" /></svg>}
        </motion.div>
        <h1 className="mt-5 font-display text-3xl font-semibold">{refund ? 'Paid, but the batch sold out' : 'Pre-order confirmed'}</h1>
        <p className="mt-2 text-muted">{refund ? o.note : `${o.farmName} will harvest and dispatch your order. You can follow it in My Orders.`}</p>
        <dl className="mt-6 divide-y divide-line rounded-2xl bg-khet text-left text-sm">
          {[['Batch', o.batchTitle], ['Quantity', `${o.quantityKg} kg`], ['Amount paid', money(o.totalAmount)], ['Expected harvest', fmtDate(o.harvestDate)], ['Transaction ID', o.tranId]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">{k}</dt><dd className={`text-right font-semibold ${k === 'Transaction ID' ? 'break-all font-mono text-xs' : ''}`}>{v}</dd></div>
          ))}
          <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">Status</dt><dd className="flex gap-1.5"><Badge v={o.status} /><Badge v={o.paymentStatus} /></dd></div>
        </dl>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="green" onClick={() => go('dashboard-user-orders')}>My orders</Button>
          <Button variant="outline" onClick={() => go('batches')}>Keep browsing</Button>
        </div>
      </motion.div>
    </div>
  );
}

export function PaymentFailed({ tranId, cancelled }: { tranId: string; cancelled?: boolean }) {
  const { data } = useLoad(() => api.orderByTran(tranId), [tranId]);
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <div className="rounded-[32px] bg-white p-8 ring-1 ring-line">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#B91C1C" strokeWidth="2.5" aria-hidden><path d="M8 8l8 8M16 8l-8 8" /></svg></div>
        <h1 className="mt-5 font-display text-3xl font-semibold">{cancelled ? 'Payment cancelled' : 'Payment failed'}</h1>
        <p className="mt-2 text-muted">{cancelled ? 'You cancelled the payment.' : 'The payment did not go through.'} Nothing was charged and no kg was booked. You can place the order again.</p>
        <div className="mt-6 flex justify-center gap-2">
          {data && <Button onClick={() => go('batch-' + data.batchId)}>Back to the batch</Button>}
          <Button variant="outline" onClick={() => go('dashboard-user-payments')}>Payment history</Button>
        </div>
      </div>
    </div>
  );
}
