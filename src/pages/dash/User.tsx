import { useState } from 'react';
import * as api from '../../lib/api';
import { fmtDate, go, money, useAuth, useLoad } from '../../lib/app';
import type { CropCategory, Order, OrderStatus } from '../../lib/types';
import { Badge, Button, CropArt, EmptyState, Input, Modal, Skeleton } from '../../components/ui';
import DashLayout from './Layout';
import { byMonth, CAT_COLOR, Donut, RankBars, SegmentBar, STATUS_COLOR, TrendChart } from './charts';
import { Panel, Stat, StatGrid, StatGrid2, StatSkeleton, Table, TableSkeleton, Tabs, Td } from './shared';

const ACTIVE: OrderStatus[] = ['confirmed', 'dispatched'];
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const daysTo = (d: string) => Math.ceil((new Date(d + 'T00:00:00').getTime() - Date.now()) / 864e5);

/** Confirmed, then dispatched, then delivered. Cancelled and failed orders show a badge instead. */
export function OrderSteps({ status }: { status: OrderStatus }) {
  const steps = ['confirmed', 'dispatched', 'delivered'];
  const at = steps.indexOf(status);
  if (at < 0) return <Badge v={status} />;
  return (
    <div className="flex items-center gap-1.5" aria-label={`Order ${status}`}>
      {steps.map((s, i) => (
        <span key={s} className="flex items-center gap-1.5">
          <span title={s} className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${i <= at ? 'bg-dhan text-white' : 'bg-khet text-muted ring-1 ring-line'}`}>
            {i < at || status === 'delivered' ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden><path d="M5 12l5 5L20 7" /></svg> : i + 1}</span>
          {i < 2 && <span className={`h-0.5 w-4 rounded ${i < at ? 'bg-dhan' : 'bg-line'}`} />}
        </span>))}
      <span className="ml-1 text-xs font-semibold capitalize">{status}</span>
    </div>
  );
}

export function UserOverview() {
  const { user } = useAuth();
  const { data, loading } = useLoad(api.myOrders);
  const list = data || [];
  const paid = list.filter(o => o.paymentStatus === 'paid');
  const active = list.filter(o => ACTIVE.includes(o.status));
  const next = [...list].filter(o => o.status === 'confirmed' && daysTo(o.harvestDate) >= 0).sort((a, b) => a.harvestDate.localeCompare(b.harvestDate))[0];
  const monthly = byMonth(paid, o => o.createdAt, o => o.totalAmount);
  const cats = Object.entries(paid.reduce<Record<string, number>>((a, o) => { a[o.category] = (a[o.category] || 0) + o.totalAmount; return a; }, {}))
    .map(([name, value]) => ({ name, value, color: CAT_COLOR[name as CropCategory] })).sort((a, b) => b.value - a.value);
  const statuses = (['confirmed', 'dispatched', 'delivered', 'cancelled', 'failed'] as OrderStatus[]).map(s => ({ name: s[0].toUpperCase() + s.slice(1), value: list.filter(o => o.status === s).length, color: STATUS_COLOR[s] }));
  const crops = Object.entries(paid.reduce<Record<string, { kg: number; cat: CropCategory }>>((a, o) => { a[o.cropName] = { kg: (a[o.cropName]?.kg || 0) + o.quantityKg, cat: o.category }; return a; }, {}))
    .map(([name, v]) => ({ name, value: v.kg, color: CAT_COLOR[v.cat] })).sort((a, b) => b.value - a.value).slice(0, 5);
  const spent = paid.reduce((a, o) => a + o.totalAmount, 0);
  return (
    <DashLayout title={`${greet()}, ${user!.name.split(' ')[0]}`} sub="Your pre-orders, spending and upcoming harvests."
      actions={<Button variant="green" onClick={() => go('batches')}>Browse harvests</Button>}>
      {loading ? <StatSkeleton /> : (
        <StatGrid>
          <Stat label="Total orders" value={list.filter(o => o.status !== 'failed').length} />
          <Stat label="Active orders" value={active.length} note="Confirmed or dispatched" />
          <Stat label="Total kg purchased" value={`${paid.reduce((a, o) => a + o.quantityKg, 0).toLocaleString('en-IN')} kg`} />
          <Stat label="Total spent" value={money(spent)} accent />
        </StatGrid>
      )}

      {!loading && next && (
        <button onClick={() => go('batch-' + next.batchId)} className="group mt-6 flex w-full flex-wrap items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 ring-line transition hover:ring-dhan sm:p-5">
          <span className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-2xl sm:block"><CropArt name={next.cropName} category={next.category} image={next.image} alt="" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-dhan">Next harvest</span>
            <span className="block font-display text-xl font-semibold leading-snug group-hover:text-dhan sm:truncate">{next.batchTitle}</span>
            <span className="block text-sm text-muted">{next.quantityKg} kg from {next.farmName}, harvest on {fmtDate(next.harvestDate)}</span>
          </span>
          <span className="rounded-2xl bg-shorshe-50 px-4 py-2 text-center ring-1 ring-shorshe-100">
            <span className="block font-display text-3xl font-semibold leading-none tnum text-[#7a5600]">{daysTo(next.harvestDate)}</span>
            <span className="text-xs text-muted">{daysTo(next.harvestDate) === 1 ? 'day to go' : 'days to go'}</span>
          </span>
        </button>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <Panel title="Monthly spending" sub="Paid pre-orders over the last 8 months. This month is in yellow.">{loading ? <Skeleton className="h-60" /> : <TrendChart data={monthly} label="Spent" />}</Panel>
        <Panel title="Spending by category" sub="Hover or tap a slice to see the amount">{loading ? <Skeleton className="h-48" /> : <Donut data={cats} center={money(spent)} sub="total spent" />}</Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="grid content-start gap-6">
          <Panel title="Orders by status" sub={`${list.length} orders in total`}>{loading ? <Skeleton className="h-24" /> : <SegmentBar data={statuses} />}</Panel>
          <Panel title="Most bought crops" sub="By kg, paid orders">{loading ? <Skeleton className="h-40" /> : <RankBars data={crops} />}</Panel>
        </div>
        <Panel title="On the way to you" action={<Button size="sm" variant="ghost" onClick={() => go('dashboard-user-orders')}>All orders</Button>}>
          {loading ? <Skeleton className="h-40" /> : active.length === 0 ? <p className="py-10 text-center text-sm text-muted">No active orders. <a href="#batches" className="font-semibold text-dhan hover:underline">Browse harvests</a></p> : (
            <ul className="divide-y divide-line">{[...active].sort((a, b) => (a.status === 'dispatched' ? -1 : 0) - (b.status === 'dispatched' ? -1 : 0)).slice(0, 4).map(o => (
              <li key={o._id} className="py-3">
                <p className="truncate font-semibold">{o.batchTitle}</p><p className="mb-2 text-xs text-muted">{o.quantityKg} kg, harvest {fmtDate(o.harvestDate)}</p><OrderSteps status={o.status} />
              </li>))}</ul>)}
        </Panel>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-dhan-800 p-5 text-white sm:p-6">
        <div><p className="font-display text-xl font-semibold">Not sure what to pre-order next?</p><p className="text-sm text-dhan-100">Tell the AI Harvest Assistant your kg and budget. It suggests open batches that fit.</p></div>
        <Button onClick={() => go('ai-assistant')}>Ask the AI Assistant</Button>
      </div>
      {list.some(o => o.paymentStatus === 'refund_pending') && <p className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-800">You have {list.filter(o => o.paymentStatus === 'refund_pending').length} order(s) with a pending refund because the farmer cancelled the batch.</p>}
    </DashLayout>
  );
}

function OrderDetails({ o, onClose }: { o: Order | null; onClose: () => void }) {
  return (
    <Modal open={!!o} onClose={onClose} title="Order details" wide>
      {o && (
        <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
          <div>
            <div className="aspect-[4/3] overflow-hidden rounded-2xl"><CropArt name={o.cropName} category={o.category} image={o.image} alt="" /></div>
            <p className="mt-3 font-display text-lg font-semibold leading-snug">{o.batchTitle}</p>
            <p className="text-sm text-muted">{o.farmName}</p>
          </div>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-khet p-3"><OrderSteps status={o.status} /><Badge v={o.paymentStatus} /></div>
            {o.note && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">{o.note}</p>}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[['Harvest date', fmtDate(o.harvestDate)], ['Ordered on', fmtDate(o.createdAt)], ['Deliver to', `${o.deliveryAddress}, ${o.deliveryDistrict}`], ['Phone', o.buyerPhone], ['Transaction ID', o.tranId]].map(([k, v]) => (
                <div key={k} className={k === 'Deliver to' ? 'col-span-2' : ''}><dt className="text-xs text-muted">{k}</dt><dd className={`font-medium ${k === 'Transaction ID' ? 'font-mono text-xs' : ''}`}>{v}</dd></div>))}
            </dl>
            <div className="rounded-2xl p-4 text-sm ring-1 ring-line tnum">
              <div className="flex justify-between"><span className="text-muted">{o.quantityKg} kg × {money(o.pricePerKg)}</span><span>{money(o.quantityKg * o.pricePerKg)}</span></div>
              <div className="mt-1 flex justify-between"><span className="text-muted">Delivery</span><span>{money(o.deliveryCharge)}</span></div>
              <div className="mt-2 flex justify-between border-t border-line pt-2 text-base font-semibold"><span>Total</span><span>{money(o.totalAmount)}</span></div>
            </div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => go('batch-' + o.batchId)}>View batch</Button><Button variant="green" onClick={onClose}>Done</Button></div>
          </div>
        </div>
      )}
    </Modal>
  );
}

type F = 'all' | OrderStatus;
export function UserOrders() {
  const { data, loading } = useLoad(api.myOrders);
  const [f, setF] = useState<F>('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Order | null>(null);
  const list = data || [];
  const opts: F[] = ['all', 'confirmed', 'dispatched', 'delivered', 'cancelled', 'failed'];
  const shown = list.filter(o => (f === 'all' || o.status === f) && (!q || `${o.batchTitle} ${o.farmName} ${o.cropName}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <DashLayout title="My orders" sub="Every pre-order you placed. Select an order to see its full details.">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={f} onChange={setF} options={opts.map(v => ({ v, label: v === 'all' ? 'All' : v[0].toUpperCase() + v.slice(1), count: list.filter(o => v === 'all' || o.status === v).length }))} />
        <label className="relative w-full sm:w-64"><span className="sr-only">Search your orders</span>
          <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by crop or farm" className="pl-9" /></label>
      </div>
      {loading ? <TableSkeleton /> : shown.length === 0 ? <EmptyState title={list.length ? 'No orders in this view' : 'No orders yet'} body={list.length ? 'Choose another status or clear the search to see the rest.' : 'Pre-order your first harvest batch.'} action={<Button variant="green" onClick={() => { if (list.length) { setF('all'); setQ(''); } else go('batches'); }}>{list.length ? 'Show all orders' : 'Browse harvests'}</Button>} /> : (<>
        <div className="hidden md:block">
          <Table head={['Batch', 'Farm', 'Kg', 'Total', 'Harvest', 'Progress', 'Payment']}>
            {shown.map(o => (
              <tr key={o._id} onClick={() => setSel(o)} className="cursor-pointer transition-colors hover:bg-dhan-50/50">
                <Td><span className="flex items-center gap-3"><span className="h-11 w-16 shrink-0 overflow-hidden rounded-xl"><CropArt name={o.cropName} category={o.category} image={o.image} alt="" /></span><span><button onClick={e => { e.stopPropagation(); setSel(o); }} className="block text-left font-semibold hover:text-dhan">{o.batchTitle}</button>{o.note && <span className="block max-w-xs text-xs text-red-700">{o.note}</span>}</span></span></Td>
                <Td className="text-muted">{o.farmName}</Td><Td className="whitespace-nowrap tnum">{o.quantityKg} kg</Td><Td className="font-semibold tnum">{money(o.totalAmount)}</Td>
                <Td className="whitespace-nowrap">{fmtDate(o.harvestDate)}</Td><Td><OrderSteps status={o.status} /></Td><Td><Badge v={o.paymentStatus} /></Td>
              </tr>
            ))}
          </Table>
        </div>
        {/* cards on mobile */}
        <ul className="space-y-3 md:hidden">
          {shown.map(o => (
            <li key={o._id}><button onClick={() => setSel(o)} className="w-full rounded-3xl bg-white p-4 text-left ring-1 ring-line">
              <div className="flex gap-3"><span className="h-14 w-20 shrink-0 overflow-hidden rounded-xl"><CropArt name={o.cropName} category={o.category} image={o.image} alt="" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{o.batchTitle}</span><span className="block text-xs text-muted">{o.quantityKg} kg, harvest {fmtDate(o.harvestDate)}</span><span className="mt-1 block font-semibold tnum">{money(o.totalAmount)}</span></span></div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><OrderSteps status={o.status} /><Badge v={o.paymentStatus} /></div>
            </button></li>))}
        </ul>
      </>)}
      <OrderDetails o={sel} onClose={() => setSel(null)} />
    </DashLayout>
  );
}

export function UserPayments() {
  const { data, loading } = useLoad(api.myPayments);
  const list = data || [];
  const ok = list.filter(p => p.status === 'VALID');
  const methods = Object.entries(ok.reduce<Record<string, number>>((a, p) => { a[p.cardType] = (a[p.cardType] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const pal = ['#3D7A35', '#D99A0B', '#1F80B8', '#C4572B', '#7E5BA8'];
  return (
    <DashLayout title="Payment history" sub="Every SSLCommerz transaction on your account, including failed and cancelled tries.">
      {!loading && list.length > 0 && (
        <div className="mb-6 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <StatGrid2>
            <Stat label="Successful payments" value={ok.length} note={money(ok.reduce((a, p) => a + p.amount, 0)) + ' paid'} />
            <Stat label="Failed or cancelled" value={list.length - ok.length} note="No money was taken" />
          </StatGrid2>
          <Panel title="How you paid" sub="Successful payments by method"><SegmentBar data={methods.map(([name, value], i) => ({ name, value, color: pal[i % pal.length] }))} /></Panel>
        </div>
      )}
      {loading ? <TableSkeleton /> : (
        <Table head={['Crop', 'Amount', 'Transaction ID', 'Method', 'Status', 'Date']} empty={list.length === 0 && <div className="p-6"><EmptyState title="No payments yet" body="Your payments appear here after your first pre-order." /></div>}>
          {list.map(p => (
            <tr key={p._id}><Td className="font-semibold">{p.cropName}</Td><Td className="font-semibold tnum">{money(p.amount)}</Td><Td className="font-mono text-xs text-muted">{p.tranId}</Td><Td>{p.cardType}</Td><Td><Badge v={p.status} /></Td><Td className="whitespace-nowrap">{fmtDate(p.createdAt)}</Td></tr>
          ))}
        </Table>
      )}
    </DashLayout>
  );
}
