import { useState } from 'react';
import * as api from '../../lib/api';
import { errMsg, useAuth, useToast } from '../../lib/app';
import { DISTRICTS } from '../../lib/types';
import { Badge, Button, Field, ImageUpload, Input, Select } from '../../components/ui';
import DashLayout from './Layout';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const u = user!;
  const [f, setF] = useState({ name: u.name, image: u.image, phone: u.phone, district: u.district, address: u.address, farmName: u.farmName });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) { toast('error', 'Name is required.'); return; }
    setBusy(true);
    // the new name and photo show in the navbar and top bar right away, no logout needed
    try { setUser(await api.updateProfile(f)); toast('success', 'Profile updated.'); }
    catch (x) { toast('error', errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <DashLayout title="Profile" sub="Your name and photo appear in the navbar and dashboard.">
      <form onSubmit={save} noValidate className="max-w-3xl space-y-6 rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8">
        <ImageUpload round value={f.image} onChange={v => set('image', v)} label="Upload photo" onError={m => toast('error', m)} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name"><Input value={f.name} onChange={e => set('name', e.target.value)} /></Field>
          <Field label="Phone"><Input value={f.phone} onChange={e => set('phone', e.target.value)} /></Field>
          <Field label="Email"><Input value={u.email} disabled /></Field>
          <div><span className="mb-1.5 block text-sm font-semibold">Role</span><div className="flex h-11 items-center"><Badge v={u.role} /></div></div>
          <Field label="District"><Select value={f.district} onChange={e => set('district', e.target.value)}>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</Select></Field>
          {u.role === 'operator' && <Field label="Farm / group name"><Input value={f.farmName} onChange={e => set('farmName', e.target.value)} /></Field>}
          <div className="sm:col-span-2"><Field label={u.role === 'operator' ? 'Farm address' : 'Delivery address'}><Input value={f.address} onChange={e => set('address', e.target.value)} /></Field></div>
        </div>
        <div className="flex justify-end"><Button type="submit" loading={busy}>Save profile</Button></div>
      </form>
    </DashLayout>
  );
}
