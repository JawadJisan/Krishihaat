import { useState } from 'react';
import * as api from '../lib/api';
import { errMsg, fmtDate, go, money, setReturnTo, useAuth, useLoad, useToast } from '../lib/app';
import { DISTRICTS } from '../lib/types';
import { Badge, Button, CropArt, Field, Input, KgBar, Modal, Select, Skeleton, SoldOut } from '../components/ui';
import NotFound from './NotFound';

export default function BatchDetails({ id }: { id: string }) {
  const { data: b, error, loading } = useLoad(() => api.getBatch(id), [id]);
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ phone: user?.phone || '', district: user?.district || 'Dhaka', address: '', quantityKg: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  if (error?.status === 404) return <NotFound />;
  if (loading || !b) return <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.5fr_1fr]"><Skeleton className="aspect-[16/9]" /><Skeleton className="h-96" /></div>;
  const blocker = api.orderBlocker(b);
  const kgNum = Number(f.quantityKg) || 0;
  const subtotal = kgNum * b.pricePerKg, total = kgNum ? subtotal + b.deliveryCharge : 0;
  const isBuyer = !user || user.role === 'user';

  const onOrder = () => {
    if (!user) { setReturnTo('batch-' + b._id); toast('info', 'Log in as a buyer to pre-order this batch.'); go('login'); return; }
    setOpen(true);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // client-side checks; the API checks the same rules again
    const er: Record<string, string> = {};
    if (!/^[0-9+\-\s]{10,}$/.test(f.phone.trim())) er.phone = 'Enter a valid phone number.';
    if (f.address.trim().length < 8) er.address = 'Enter the full delivery address.';
    if (!Number.isInteger(kgNum) || !f.quantityKg) er.quantityKg = 'Enter a whole number of kg.';
    else if (kgNum < b.minOrderKg) er.quantityKg = `Minimum order is ${b.minOrderKg} kg.`;
    else if (kgNum > b.availableKg) er.quantityKg = `Only ${b.availableKg} kg is left.`;
    setErrs(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { const o = await api.createOrder(b._id, { ...f, quantityKg: kgNum }); toast('info', 'Redirecting to SSLCommerz…'); go('checkout-' + o.tranId); }
    catch (x) { toast('error', errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-10 sm:px-6 lg:pb-10">
      <nav className="text-sm text-muted" aria-label="Breadcrumb"><a href="#batches" className="hover:text-dhan">Harvest batches</a> <span aria-hidden>/</span> {b.cropName}</nav>
      <div className="mt-5 grid gap-10 lg:grid-cols-[1.45fr_1fr]">
        <div>
          <div className="relative aspect-[16/9] overflow-hidden rounded-[32px] ring-1 ring-line"><CropArt name={b.cropName} category={b.category} image={b.image} alt={b.title} />
            <div className="absolute left-4 top-4 flex gap-2">{b.availableKg <= 0 && <SoldOut />}<Badge v={b.status} /></div></div>
          <p className="mt-8 text-sm font-semibold text-dhan">{b.cropName} · {b.category}</p>
          <h1 className="mt-1 font-display text-4xl font-semibold leading-tight tracking-tight">{b.title}</h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink/85">{b.description}</p>
          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line sm:grid-cols-3">
            {[['District', b.district], ['Harvest date', fmtDate(b.harvestDate)], ['Minimum order', `${b.minOrderKg} kg`], ['Delivery charge', money(b.deliveryCharge)], ['Total offered', `${b.totalKg.toLocaleString('en-IN')} kg`], ['Price per kg', money(b.pricePerKg)]].map(([k, v]) => (
              <div key={k} className="bg-white p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 font-semibold tnum">{v}</dd></div>
            ))}
          </dl>
        </div>
        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[28px] bg-white p-6 ring-1 ring-line">
            <p className="text-sm text-muted">Price per kg</p>
            <p className="font-display text-5xl font-semibold tnum">{money(b.pricePerKg)}</p>
            <div className="mt-5"><KgBar sold={api.soldKg(b)} total={b.totalKg} /></div>
            <Button size="lg" className="mt-6 w-full" disabled={!!blocker || !isBuyer} onClick={onOrder}>Pre-order now</Button>
            {blocker && <p className="mt-3 rounded-xl bg-khet p-3 text-sm text-muted">{blocker}</p>}
            {!blocker && !isBuyer && <p className="mt-3 rounded-xl bg-khet p-3 text-sm text-muted">Only buyers can place orders. You are logged in as {user!.role === 'admin' ? 'an admin' : 'an operator'}.</p>}
          </div>
          <div className="rounded-[28px] bg-dhan-50 p-6 ring-1 ring-dhan-100">
            <p className="text-sm text-muted">Grown by</p>
            <p className="mt-1 font-display text-2xl font-semibold text-dhan">{b.farmName}</p>
            <p className="mt-1 text-sm text-muted">{b.operatorName}, {b.district}</p>
            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-dhan"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6z" /><path d="M9 12l2 2 4-4" /></svg>Verified by KrishiHaat</p>
          </div>
        </aside>
      </div>

      {/* mobile: price and order button stay visible at the bottom */}
      {!blocker && isBuyer && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div><p className="font-display text-xl font-semibold leading-none tnum">{money(b.pricePerKg)}<span className="text-sm font-normal text-muted">/kg</span></p><p className="text-xs text-muted">{b.availableKg.toLocaleString('en-IN')} kg left</p></div>
          <Button onClick={onOrder}>Pre-order now</Button>
        </div>)}

      <Modal open={open} onClose={() => setOpen(false)} title="Pre-order this batch" wide>
        <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><Input value={user?.name || ''} disabled /></Field>
          <Field label="Email"><Input value={user?.email || ''} disabled /></Field>
          <Field label="Phone" error={errs.phone}><Input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} inputMode="tel" placeholder="01XXXXXXXXX" /></Field>
          <Field label="Delivery district"><Select value={f.district} onChange={e => setF({ ...f, district: e.target.value })}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</Select></Field>
          <div className="sm:col-span-2"><Field label="Delivery address" error={errs.address}><Input value={f.address} onChange={e => setF({ ...f, address: e.target.value })} placeholder="House, road, area" /></Field></div>
          <div><Field label="Quantity (kg)" error={errs.quantityKg} hint={`Minimum ${b.minOrderKg} kg, ${b.availableKg} kg left`}><Input type="number" min={b.minOrderKg} max={b.availableKg} step="1" value={f.quantityKg} onChange={e => setF({ ...f, quantityKg: e.target.value })} /></Field>
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Quick quantity">{[...new Set([1, 2, 5, 10].map(m => b.minOrderKg * m).filter(v => v <= b.availableKg))].map(v => (
              <button type="button" key={v} onClick={() => setF({ ...f, quantityKg: String(v) })} className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition-colors ${kgNum === v ? 'bg-dhan text-white ring-dhan' : 'bg-white text-ink ring-line hover:ring-dhan'}`}>{v} kg</button>))}</div></div>
          <div className="rounded-2xl bg-khet p-4 text-sm tnum" aria-live="polite">
            <div className="flex justify-between"><span className="text-muted">{kgNum || 0} kg × {money(b.pricePerKg)}</span><span>{money(subtotal)}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-muted">Delivery</span><span>{kgNum ? money(b.deliveryCharge) : money(0)}</span></div>
            <div className="mt-2 flex justify-between border-t border-line pt-2 text-base font-semibold"><span>Total</span><span>{money(total)}</span></div>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" loading={busy}>Pay {total ? money(total) : ''} with SSLCommerz</Button></div>
        </form>
      </Modal>
    </div>
  );
}
