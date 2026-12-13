import { useState } from 'react';
import * as api from '../../lib/api';
import { writeBatchDescription } from '../../lib/ai';
import { errMsg, fmtDate, go, money, useAuth, useLoad, useToast } from '../../lib/app';
import { DISTRICTS, type Batch, type BatchStatus } from '../../lib/types';
import { Badge, Button, Confirm, CropArt, EmptyState, Field, ImageUpload, Input, KgBar, Modal, Select, Skeleton, SoldOut, Textarea } from '../../components/ui';
import DashLayout from './Layout';
import { byMonth, CAT_COLOR, Donut, RankBars, TrendChart } from './charts';
import { Panel, Stat, StatGrid, StatSkeleton, Table, TableSkeleton, Tabs, Td } from './shared';
import NotFound from '../NotFound';

const SHADES = ['#3D7A35', '#D99A0B', '#1F80B8', '#C4572B', '#7E5BA8', '#A8692E'];

function VerifyBanner() {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-3xl border-2 border-dashed border-shorshe bg-shorshe-50 p-5">
      <svg className="mt-0.5 shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C48C08" strokeWidth="2.2" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 7v6l3 2" /></svg>
      <div><p className="font-semibold">Your account is waiting for admin verification.</p><p className="text-sm text-muted">You can create batches after you are verified. This usually takes one working day.</p></div>
    </div>
  );
}

export function OperatorOverview() {
  const { user } = useAuth();
  const s = useLoad(api.operatorStats);
  const b = useLoad(api.myBatches);
  const o = useLoad(api.operatorOrders);
  const open = (b.data || []).filter(x => x.status === 'open');
  const paidO = (o.data || []).filter(x => x.paymentStatus === 'paid');
  // one colour per crop, fixed by crop name order so a crop keeps its colour
  const cropNames = [...new Set((o.data || []).map(x => x.cropName))].sort();
  const byCrop = Object.entries(paidO.reduce<Record<string, number>>((a, x) => { a[x.cropName] = (a[x.cropName] || 0) + x.totalAmount; return a; }, {}))
    .map(([name, value]) => ({ name, value, color: SHADES[cropNames.indexOf(name) % SHADES.length] })).sort((a, c) => c.value - a.value);
  const perBatch = Object.values(paidO.reduce<Record<string, { name: string; value: number; color: string }>>((a, x) => { a[x.batchId] = { name: x.batchTitle, value: (a[x.batchId]?.value || 0) + x.quantityKg, color: CAT_COLOR[x.category] }; return a; }, {}))
    .sort((a, c) => c.value - a.value).slice(0, 5);
  return (
    <DashLayout title={`Welcome, ${user!.name.split(' ')[0]}`} sub={user!.farmName}>
      {s.data && !s.data.isVerified && <VerifyBanner />}
      {s.loading || !s.data ? <StatSkeleton /> : (
        <StatGrid>
          <Stat label="Total batches" value={s.data.totalBatches} />
          <Stat label="Open batches" value={s.data.openBatches} />
          <Stat label="Total kg sold" value={`${s.data.kgSold.toLocaleString('en-IN')} kg`} />
          <Stat label="Total revenue" value={money(s.data.revenue)} note="Valid payments, minus refunds pending" accent />
        </StatGrid>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <Panel title="Monthly revenue" sub="Paid orders on your batches, last 8 months">{o.loading ? <Skeleton className="h-60" /> : <TrendChart data={byMonth(paidO, x => x.createdAt, x => x.totalAmount)} label="Revenue" />}</Panel>
        <Panel title="Revenue by crop" sub="Hover or tap a slice to see the amount">{o.loading ? <Skeleton className="h-48" /> : <Donut data={byCrop} center={money(paidO.reduce((a, x) => a + x.totalAmount, 0))} sub="from paid orders" />}</Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.55fr]">
        <Panel title="Kg sold per batch" sub="Top batches by booked kg">{o.loading ? <Skeleton className="h-40" /> : <RankBars data={perBatch} />}</Panel>
        <Panel title="Open batches" sub="How much of each batch is booked" action={s.data?.isVerified && <Button size="sm" onClick={() => go('dashboard-operator-add-batch')}>Add a batch</Button>}>
          {b.loading ? <Skeleton className="h-40" /> : open.length === 0 ? <p className="py-8 text-center text-sm text-muted">No open batches right now.</p> : (
            <ul className="grid gap-4 md:grid-cols-2">{open.map(x => (
              <li key={x._id} className="rounded-2xl bg-khet p-4">
                <div className="flex items-start justify-between gap-3"><button onClick={() => go('dashboard-operator-batch-' + x._id)} className="text-left font-semibold hover:text-dhan">{x.title}</button>{x.availableKg <= 0 && <SoldOut />}</div>
                <p className="mb-3 text-xs text-muted">Harvest {fmtDate(x.harvestDate)}, {money(x.pricePerKg)}/kg</p><KgBar sold={api.soldKg(x)} total={x.totalKg} />
              </li>))}</ul>)}
        </Panel>
      </div>
    </DashLayout>
  );
}

type BF = { cropId: string; title: string; description: string; image: string; district: string; harvestDate: string; totalKg: string; pricePerKg: string; minOrderKg: string; deliveryCharge: string };
const tomorrow = () => new Date(Date.now() + 864e5).toISOString().slice(0, 10);

function BatchForm({ initial, submitLabel, onSubmit, onCancel, editing }: { initial: BF; submitLabel: string; onSubmit: (v: api.BatchInput) => Promise<void>; onCancel?: () => void; editing?: Batch }) {
  const { user } = useAuth();
  const toast = useToast();
  const crops = useLoad(api.publicCrops);
  const [f, setF] = useState<BF>(initial);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState(false);
  const set = (k: keyof BF, v: string) => setF(x => ({ ...x, [k]: v }));
  const cropName = (crops.data || []).find(c => c._id === f.cropId)?.name || editing?.cropName || '';

  const writeWithAI = async () => {
    if (!f.cropId || !f.district) { toast('error', 'Choose a crop and district first.'); return; }
    setAi(true);
    try {
      const r = await writeBatchDescription({ crop: cropName, district: f.district, keywords: f.description, farm: user!.farmName });
      set('description', r.text);
      toast('success', r.source === 'ai' ? 'Description written by AI. Edit it if you like.' : 'AI is not available here, so a template was used.');
    } finally { setAi(false); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.cropId) er.cropId = 'Choose a crop.';
    if (f.title.trim().length < 6) er.title = 'Use at least 6 characters.';
    if (f.description.trim().length < 30) er.description = 'Describe the batch in at least 30 characters.';
    if (!f.district) er.district = 'Choose a district.';
    if (!f.harvestDate) er.harvestDate = 'Pick a harvest date.';
    else if (!editing && f.harvestDate < tomorrow()) er.harvestDate = 'Harvest date must be in the future.';
    if (!(Number(f.totalKg) > 0)) er.totalKg = 'Enter a positive number.';
    if (!(Number(f.pricePerKg) > 0)) er.pricePerKg = 'Enter a positive number.';
    if (!(Number(f.minOrderKg) > 0)) er.minOrderKg = 'Enter a positive number.';
    else if (Number(f.minOrderKg) > Number(f.totalKg)) er.minOrderKg = 'Cannot be more than total kg.';
    if (!(Number(f.deliveryCharge) >= 0) || f.deliveryCharge === '') er.deliveryCharge = 'Enter 0 or more.';
    if (editing && Number(f.totalKg) < api.soldKg(editing)) er.totalKg = `Cannot be lower than the ${api.soldKg(editing)} kg already sold.`;
    setErrs(er);
    if (Object.keys(er).length) { toast('error', 'Fix the highlighted fields.'); return; }
    setBusy(true);
    try { await onSubmit({ ...f, totalKg: +f.totalKg, pricePerKg: +f.pricePerKg, minOrderKg: +f.minOrderKg, deliveryCharge: +f.deliveryCharge }); }
    catch (x) { toast('error', errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field label="Crop" error={errs.cropId}><Select value={f.cropId} onChange={e => set('cropId', e.target.value)}><option value="">Choose a crop</option>{(crops.data || []).map(c => <option key={c._id} value={c._id}>{c.name} ({c.category})</option>)}</Select></Field>
      <Field label="District" error={errs.district}><Select value={f.district} onChange={e => set('district', e.target.value)}><option value="">Choose a district</option>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</Select></Field>
      <div className="sm:col-span-2"><Field label="Batch title" error={errs.title}><Input value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Rajshahi Himsagar, early harvest" /></Field></div>
      <div className="sm:col-span-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold">Description</span>
          <button type="button" onClick={writeWithAI} disabled={ai} className="inline-flex items-center gap-1.5 rounded-full bg-shorshe-100 px-3 py-1 text-xs font-semibold text-[#7a5600] hover:bg-shorshe hover:text-ink disabled:opacity-60">
            {ai ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent" /> : <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" /></svg>}
            {ai ? 'Writing…' : 'Write with AI'}
          </button>
        </div>
        <Textarea value={f.description} onChange={e => set('description', e.target.value)} placeholder="Type a few notes (e.g. formalin-free, 20 kg crates), then press Write with AI" aria-label="Description" />
        {errs.description && <span className="mt-1 block text-xs font-semibold text-red-700">{errs.description}</span>}
      </div>
      <Field label="Harvest date" error={errs.harvestDate}><Input type="date" min={editing ? undefined : tomorrow()} value={f.harvestDate} onChange={e => set('harvestDate', e.target.value)} /></Field>
      <Field label="Total kg" error={errs.totalKg}><Input type="number" min="1" value={f.totalKg} onChange={e => set('totalKg', e.target.value)} /></Field>
      <Field label="Price per kg (BDT)" error={errs.pricePerKg}><Input type="number" min="1" value={f.pricePerKg} onChange={e => set('pricePerKg', e.target.value)} /></Field>
      <Field label="Minimum order (kg)" error={errs.minOrderKg}><Input type="number" min="1" value={f.minOrderKg} onChange={e => set('minOrderKg', e.target.value)} /></Field>
      <Field label="Delivery charge (BDT)" error={errs.deliveryCharge}><Input type="number" min="0" value={f.deliveryCharge} onChange={e => set('deliveryCharge', e.target.value)} /></Field>
      <div className="sm:col-span-2"><span className="mb-1.5 block text-sm font-semibold">Batch image</span><ImageUpload value={f.image} onChange={v => set('image', v)} label="Upload image" onError={m => toast('error', m)} /></div>
      <Field label="Operator"><Input value={`${user!.name}, ${user!.farmName}`} disabled /></Field>
      <Field label="Operator email"><Input value={user!.email} disabled /></Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  );
}

export function AddBatch() {
  const { user } = useAuth();
  const toast = useToast();
  return (
    <DashLayout title="Add a batch" sub="Post an upcoming harvest. Buyers can pre-order it right away.">
      {user!.isVerified ? (
        <div className="max-w-3xl rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8">
          <BatchForm initial={{ cropId: '', title: '', description: '', image: '', district: user!.district || '', harvestDate: '', totalKg: '', pricePerKg: '', minOrderKg: '', deliveryCharge: '120' }}
            submitLabel="Create batch"
            onSubmit={async v => { await api.createBatch(v); toast('success', 'Batch created and open for pre-orders.'); go('dashboard-operator-my-batches'); }} />
        </div>
      ) : (<>
        <VerifyBanner />
        <EmptyState title="Adding batches is locked" body="An admin needs to verify your farmer group first." action={<Button variant="outline" onClick={() => go('dashboard-operator')}>Back to overview</Button>} />
      </>)}
    </DashLayout>
  );
}

const NEXT_LABEL: Partial<Record<BatchStatus, string>> = { dispatched: 'Mark dispatched', delivered: 'Mark delivered' };
type BS = 'all' | BatchStatus;

export function MyBatches() {
  const { user } = useAuth();
  const { data, loading, reload } = useLoad(api.myBatches);
  const toast = useToast();
  const [tab, setTab] = useState<BS>('all');
  const [edit, setEdit] = useState<Batch | null>(null);
  const [del, setDel] = useState<Batch | null>(null);
  const [cancel, setCancel] = useState<Batch | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const list = data || [];
  const move = async (b: Batch, next: BatchStatus) => {
    setMoving(b._id + next);
    try {
      await api.setBatchStatus(b._id, next);
      toast('success', next === 'cancelled' ? 'Batch cancelled. Paid orders are marked refund pending.' : `Batch ${next}. Its orders were updated too.`);
      reload();
    } catch (x) { toast('error', errMsg(x)); } finally { setMoving(null); }
  };
  return (
    <DashLayout title="My batches" sub="Edit open batches, move them forward, or cancel a failed harvest."
      actions={<div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onChange={setTab} options={(['all', 'open', 'dispatched', 'delivered', 'cancelled'] as BS[]).map(v => ({ v, label: v === 'all' ? 'All' : v[0].toUpperCase() + v.slice(1), count: list.filter(b => v === 'all' || b.status === v).length }))} />
        {user!.isVerified && <Button onClick={() => go('dashboard-operator-add-batch')}>Add a batch</Button>}
      </div>}>
      {loading ? <TableSkeleton /> : (
        <Table head={['Batch', 'Harvest', 'Sold / total', 'Price', 'Status', 'Actions']} empty={list.length === 0 && <div className="p-6"><EmptyState title="No batches yet" body="Create your first harvest batch to start taking pre-orders." /></div>}>
          {list.filter(b => tab === 'all' || b.status === tab).map(b => (
            <tr key={b._id}>
              <Td><button onClick={() => go('dashboard-operator-batch-' + b._id)} className="flex items-center gap-3 text-left hover:text-dhan"><span className="h-11 w-16 shrink-0 overflow-hidden rounded-xl"><CropArt name={b.cropName} category={b.category} image={b.image} alt="" /></span><span><span className="block font-semibold">{b.title}</span><span className="text-xs text-muted">{b.cropName}</span></span></button></Td>
              <Td className="whitespace-nowrap">{fmtDate(b.harvestDate)}</Td>
              <Td className="min-w-[150px] tnum"><span className="font-semibold">{api.soldKg(b)}</span> / {b.totalKg} kg{b.status === 'open' && b.availableKg <= 0 && <span className="ml-2"><SoldOut /></span>}</Td>
              <Td className="tnum">{money(b.pricePerKg)}</Td>
              <Td><Badge v={b.status} /></Td>
              <Td className="whitespace-nowrap"><div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="soft" onClick={() => go('dashboard-operator-batch-' + b._id)}>View orders</Button>
                {api.BATCH_NEXT[b.status]?.filter(n => n !== 'cancelled').map(n => <Button key={n} size="sm" variant="green" loading={moving === b._id + n} onClick={() => move(b, n)}>{NEXT_LABEL[n]}</Button>)}
                {b.status === 'open' && (<>
                  <Button size="sm" variant="outline" onClick={() => setEdit(b)}>Edit</Button>
                  <Button size="sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => setCancel(b)}>Cancel</Button>
                  <Button size="sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => setDel(b)}>Delete</Button>
                </>)}
              </div></Td>
            </tr>
          ))}
        </Table>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit batch" wide>
        {edit && <BatchForm editing={edit} submitLabel="Save changes" onCancel={() => setEdit(null)}
          initial={{ cropId: edit.cropId, title: edit.title, description: edit.description, image: edit.image, district: edit.district, harvestDate: edit.harvestDate, totalKg: String(edit.totalKg), pricePerKg: String(edit.pricePerKg), minOrderKg: String(edit.minOrderKg), deliveryCharge: String(edit.deliveryCharge) }}
          onSubmit={async v => { await api.updateBatch(edit._id, v); toast('success', 'Batch updated.'); setEdit(null); reload(); }} />}
      </Modal>
      <Confirm open={!!cancel} onClose={() => setCancel(null)} title="Cancel this batch?" danger confirmLabel="Cancel batch"
        body={<><b className="text-ink">{cancel?.title}</b> will stop taking orders. Every paid order of this batch becomes <b className="text-ink">Cancelled / Refund pending</b>. This cannot be undone.</>}
        onConfirm={async () => { await move(cancel!, 'cancelled'); setCancel(null); }} />
      <Confirm open={!!del} onClose={() => setDel(null)} title="Delete this batch?" danger confirmLabel="Delete batch"
        body={<><b className="text-ink">{del?.title}</b> will be removed. A batch with confirmed orders cannot be deleted; cancel it instead.</>}
        onConfirm={async () => { try { await api.deleteBatch(del!._id); toast('success', 'Batch deleted.'); setDel(null); reload(); } catch (x) { toast('error', errMsg(x)); setDel(null); } }} />
    </DashLayout>
  );
}

/** The buyer list of one batch (like the passenger list in the module). */
export function BatchOrders({ id }: { id: string }) {
  const { data, error, loading } = useLoad(() => api.batchOrders(id), [id]);
  if (error?.status === 404 || error?.status === 403) return <DashLayout title="Batch orders"><NotFound title="Batch not found" body={error.message} /></DashLayout>;
  const orders = data?.orders || [];
  const valid = orders.filter(o => ['confirmed', 'dispatched', 'delivered'].includes(o.status));
  return (
    <DashLayout title={data?.batch.title || 'Batch orders'} sub="The buyer list for this batch." actions={<Button variant="outline" onClick={() => go('dashboard-operator-my-batches')}>Back to my batches</Button>}>
      {loading || !data ? <StatSkeleton /> : (<>
        <StatGrid>
          <Stat label="Orders" value={valid.length} note={`${orders.length - valid.length} failed or cancelled`} />
          <Stat label="Kg sold" value={`${valid.reduce((a, o) => a + o.quantityKg, 0)} kg`} />
          <Stat label="Kg left" value={`${data.batch.availableKg} kg`} note={`of ${data.batch.totalKg} kg`} />
          <Stat label="Revenue" value={money(valid.reduce((a, o) => a + o.totalAmount, 0))} accent />
        </StatGrid>
        <div className="mt-6">
          <Table head={['Buyer', 'Phone', 'Delivery', 'Kg', 'Amount', 'Order', 'Payment']} empty={orders.length === 0 && <div className="p-6"><EmptyState title="No orders yet" body="Buyers who pre-order this batch will appear here." /></div>}>
            {orders.map(o => (
              <tr key={o._id}>
                <Td><span className="block font-semibold">{o.buyerName}</span><span className="text-xs text-muted">{o.buyerEmail}</span></Td>
                <Td className="tnum">{o.buyerPhone}</Td>
                <Td><span className="block">{o.deliveryAddress}</span><span className="text-xs text-muted">{o.deliveryDistrict}</span></Td>
                <Td className="tnum">{o.quantityKg} kg</Td><Td className="font-semibold tnum">{money(o.totalAmount)}</Td>
                <Td><Badge v={o.status} /></Td><Td><Badge v={o.paymentStatus} /></Td>
              </tr>
            ))}
          </Table>
        </div>
      </>)}
    </DashLayout>
  );
}
