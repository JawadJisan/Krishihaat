import { useState } from 'react';
import * as api from '../../lib/api';
import { errMsg, fmtDate, money, useLoad, useToast } from '../../lib/app';
import { CATEGORIES, type BatchStatus, type Crop, type CropCategory, type PublicUser, type TxStatus } from '../../lib/types';
import { Avatar, Badge, Button, Confirm, CropArt, EmptyState, Field, ImageUpload, Input, Modal, Select, Skeleton, Textarea } from '../../components/ui';
import DashLayout from './Layout';
import { byMonth, SegmentBar, STATUS_COLOR, TrendChart } from './charts';
import { Panel, RevenueChart, Stat, StatGrid, StatSkeleton, Table, TableSkeleton, Tabs, Td } from './shared';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function AdminOverview() {
  const { data: s, loading } = useLoad(api.adminStats);
  return (
    <DashLayout title="Platform analytics" sub="Built from aggregation pipelines over users, batches and payments.">
      {loading || !s ? <StatSkeleton /> : (
        <StatGrid>
          <Stat label="Total users" value={s.users} />
          <Stat label="Total operators" value={s.operators} note={`${s.pendingOperators} waiting for verification`} />
          <Stat label="Total batches" value={s.batches} />
          <Stat label="Total revenue" value={money(s.revenue)} note="All valid payments" accent />
        </StatGrid>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Revenue by crop category" sub="$group by category, $sum of valid payment amounts">{loading || !s ? <Skeleton className="h-64" /> : <RevenueChart data={s.revenueByCategory} />}</Panel>
        <Panel title="Top farmer groups" sub="By revenue">
          {loading || !s ? <Skeleton className="h-48" /> : (
            <ol className="space-y-4">{s.topFarms.map((f, i) => (
              <li key={f.farm} className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-shorshe-100 font-display font-semibold text-[#7a5600]">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{f.farm}</span><span className="font-semibold tnum">{money(f.revenue)}</span></li>
            ))}</ol>)}
        </Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Monthly revenue" sub="$group by month over valid payments">{loading || !s ? <Skeleton className="h-60" /> : <TrendChart data={byMonth(s.validPayments, p => p.createdAt, p => p.amount)} label="Revenue" />}</Panel>
        <div className="grid gap-6">
          <Panel title="Orders by status">{loading || !s ? <Skeleton className="h-20" /> : <SegmentBar data={s.orderStatus.map(x => ({ name: cap(x.status), value: x.count, color: STATUS_COLOR[x.status] }))} />}</Panel>
          <Panel title="Batches by status">{loading || !s ? <Skeleton className="h-20" /> : <SegmentBar data={s.batchStatus.map(x => ({ name: cap(x.status), value: x.count, color: x.status === 'open' ? '#D99A0B' : STATUS_COLOR[x.status] }))} />}</Panel>
        </div>
      </div>
    </DashLayout>
  );
}

type CF = { name: string; category: CropCategory; image: string; season: string; description: string };
export function AdminCrops() {
  const { data, loading, reload } = useLoad(api.adminCrops);
  const toast = useToast();
  const [form, setForm] = useState<{ id?: string; v: CF } | null>(null);
  const [del, setDel] = useState<Crop | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return;
    setBusy(true);
    try { form.id ? await api.updateCrop(form.id, form.v) : await api.createCrop(form.v); toast('success', form.id ? 'Crop updated.' : 'Crop added.'); setForm(null); reload(); }
    catch (x) { toast('error', errMsg(x)); } finally { setBusy(false); }
  };
  const blank: CF = { name: '', category: 'Fruit', image: '', season: '', description: '' };
  const setV = (k: keyof CF, v: string) => form && setForm({ ...form, v: { ...form.v, [k]: v } });
  return (
    <DashLayout title="Manage crops" sub="The master list operators create batches from." actions={<Button onClick={() => setForm({ v: blank })}>Add a crop</Button>}>
      {loading ? <TableSkeleton /> : (
        <Table head={['Crop', 'Category', 'Season', 'Status', 'Actions']}>
          {(data || []).map(c => (
            <tr key={c._id}>
              <Td><div className="flex items-center gap-3"><span className="h-11 w-16 shrink-0 overflow-hidden rounded-xl"><CropArt name={c.name} category={c.category} image={c.image} alt="" /></span><span><span className="block font-semibold">{c.name}</span><span className="block max-w-xs truncate text-xs text-muted">{c.description}</span></span></div></Td>
              <Td>{c.category}</Td><Td className="whitespace-nowrap">{c.season}</Td>
              <Td><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${c.isActive ? 'bg-dhan-50 text-dhan ring-dhan-100' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{c.isActive ? 'Active' : 'Inactive'}</span></Td>
              <Td className="whitespace-nowrap"><div className="flex gap-1.5">
                <Button size="sm" variant="soft" onClick={() => setForm({ id: c._id, v: { name: c.name, category: c.category, image: c.image, season: c.season, description: c.description } })}>Edit</Button>
                <Button size="sm" variant="outline" onClick={async () => { const x = await api.toggleCrop(c._id); toast('success', `${x.name} is now ${x.isActive ? 'active' : 'inactive'}.`); reload(); }}>{c.isActive ? 'Deactivate' : 'Activate'}</Button>
                <Button size="sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => setDel(c)}>Delete</Button>
              </div></Td>
            </tr>
          ))}
        </Table>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit crop' : 'Add a crop'} wide>
        {form && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Crop name"><Input required value={form.v.name} onChange={e => setV('name', e.target.value)} placeholder="e.g. Amrapali Mango" /></Field>
            <Field label="Category"><Select value={form.v.category} onChange={e => setV('category', e.target.value)}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</Select></Field>
            <div className="sm:col-span-2"><Field label="Season"><Input required value={form.v.season} onChange={e => setV('season', e.target.value)} placeholder="e.g. June to August" /></Field></div>
            <div className="sm:col-span-2"><Field label="Description"><Textarea required value={form.v.description} onChange={e => setV('description', e.target.value)} /></Field></div>
            <div className="sm:col-span-2"><ImageUpload value={form.v.image} onChange={v => setV('image', v)} label="Upload image" onError={m => toast('error', m)} /></div>
            <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" loading={busy}>{form.id ? 'Save changes' : 'Add crop'}</Button></div>
          </form>
        )}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title="Delete this crop?" danger confirmLabel="Delete crop"
        body={<><b className="text-ink">{del?.name}</b> will be removed. A crop used by any batch cannot be deleted; make it inactive instead.</>}
        onConfirm={async () => { try { await api.deleteCrop(del!._id); toast('success', 'Crop deleted.'); reload(); } catch (x) { toast('error', errMsg(x)); } setDel(null); }} />
    </DashLayout>
  );
}

type UF = 'all' | 'user' | 'operator' | 'pending' | 'admin';
export function AdminUsers() {
  const { data, loading, reload } = useLoad(api.adminUsers);
  const toast = useToast();
  const [f, setF] = useState<UF>('all');
  const list = data || [];
  const opts: { v: UF; label: string }[] = [{ v: 'all', label: 'All' }, { v: 'user', label: 'Users' }, { v: 'operator', label: 'Operators' }, { v: 'pending', label: 'Waiting verification' }, { v: 'admin', label: 'Admins' }];
  const match = (v: UF, u: PublicUser) => v === 'all' || (v === 'pending' ? u.role === 'operator' && !u.isVerified : u.role === v);
  return (
    <DashLayout title="Manage users" sub="Verify farmer groups before they can post batches." actions={<Tabs value={f} onChange={setF} options={opts.map(o => ({ ...o, count: list.filter(u => match(o.v, u)).length }))} />}>
      {loading ? <TableSkeleton /> : (
        <Table head={['User', 'Role', 'District', 'Joined', 'Verification']}>
          {list.filter(u => match(f, u)).map(u => (
            <tr key={u._id}>
              <Td><div className="flex items-center gap-3"><Avatar name={u.name} image={u.image} size={34} /><span><span className="block font-semibold">{u.name}</span><span className="text-xs text-muted">{u.email}{u.farmName ? ` · ${u.farmName}` : ''}</span></span></div></Td>
              <Td><Badge v={u.role} /></Td><Td>{u.district || '—'}</Td><Td className="whitespace-nowrap">{fmtDate(u.createdAt)}</Td>
              <Td>{u.role !== 'operator' ? <span className="text-muted">Not needed</span> : (
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold ${u.isVerified ? 'text-dhan' : 'text-[#7a5600]'}`}>{u.isVerified ? 'Verified' : 'Pending'}</span>
                  <Button size="sm" variant={u.isVerified ? 'outline' : 'green'} onClick={async () => {
                    try { await api.setVerified(u._id, !u.isVerified); toast('success', `${u.farmName} is ${u.isVerified ? 'no longer verified' : 'now verified'}.`); reload(); }
                    catch (x) { toast('error', errMsg(x)); }
                  }}>{u.isVerified ? 'Unverify' : 'Verify'}</Button>
                </div>)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </DashLayout>
  );
}

type BF = 'all' | BatchStatus;
export function AdminBatches() {
  const { data, loading } = useLoad(api.adminBatches);
  const [f, setF] = useState<BF>('all');
  const list = data || [];
  return (
    <DashLayout title="All batches" sub="Every batch on the platform. Read only."
      actions={<Tabs value={f} onChange={setF} options={(['all', 'open', 'dispatched', 'delivered', 'cancelled'] as BF[]).map(v => ({ v, label: v === 'all' ? 'All' : cap(v), count: list.filter(b => v === 'all' || b.status === v).length }))} />}>
      {loading ? <TableSkeleton /> : (
        <Table head={['Batch', 'Operator', 'Crop', 'Harvest', 'Sold / total', 'Status']}>
          {list.filter(b => f === 'all' || b.status === f).map(b => (
            <tr key={b._id}>
              <Td className="font-semibold">{b.title}</Td>
              <Td><span className="block">{b.farmName}</span><span className="text-xs text-muted">{b.operatorName}</span></Td>
              <Td>{b.cropName}</Td><Td className="whitespace-nowrap">{fmtDate(b.harvestDate)}</Td>
              <Td className="tnum">{api.soldKg(b)} / {b.totalKg} kg</Td><Td><Badge v={b.status} /></Td>
            </tr>
          ))}
        </Table>
      )}
    </DashLayout>
  );
}

type TF = 'all' | TxStatus;
export function AdminTransactions() {
  const { data, loading } = useLoad(api.adminPayments);
  const [f, setF] = useState<TF>('all');
  const list = data || [];
  const revenue = list.filter(p => p.status === 'VALID').reduce((a, p) => a + p.amount, 0);
  return (
    <DashLayout title="Transactions" sub="Every SSLCommerz record saved in the payments collection."
      actions={<Tabs value={f} onChange={setF} options={(['all', 'VALID', 'FAILED', 'CANCELLED'] as TF[]).map(v => ({ v, label: v === 'all' ? 'All' : v[0] + v.slice(1).toLowerCase(), count: list.filter(p => v === 'all' || p.status === v).length }))} />}>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Total valid revenue" value={money(revenue)} accent />
        <Stat label="Transactions" value={list.length || '…'} />
        <Stat label="Failed or cancelled" value={list.filter(p => p.status !== 'VALID').length} />
      </div>
      {loading ? <TableSkeleton /> : (
        <Table head={['Transaction ID', 'Buyer', 'Operator', 'Crop', 'Amount', 'Method', 'Status', 'Date']} empty={list.length === 0 && <div className="p-6"><EmptyState title="No transactions" body="Payments will appear here." /></div>}>
          {list.filter(p => f === 'all' || p.status === f).map(p => (
            <tr key={p._id}>
              <Td className="font-mono text-xs">{p.tranId}</Td><Td>{p.buyerEmail}</Td><Td className="text-muted">{p.operatorEmail}</Td><Td>{p.cropName}</Td>
              <Td className="font-semibold tnum">{money(p.amount)}</Td><Td>{p.cardType}</Td><Td><Badge v={p.status} /></Td><Td className="whitespace-nowrap">{fmtDate(p.createdAt)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </DashLayout>
  );
}
