import { useState, type ReactNode } from 'react';
import * as api from '../lib/api';
import { dashFor, errMsg, go, takeReturnTo, useAuth, useToast } from '../lib/app';
import { DISTRICTS, type PublicUser } from '../lib/types';
import { Logo } from '../components/layout';
import { Button, Field, Input, Select } from '../components/ui';

const DEMO = [
  { role: 'User (buyer)', email: 'user@krishihaat.com', password: 'User@123', note: 'Nadia: orders in every status' },
  { role: 'Operator', email: 'karim@krishihaat.com', password: 'Operator@123', note: 'Karim: Barind Mango Growers, verified' },
  { role: 'Operator (unverified)', email: 'motin@krishihaat.com', password: 'Operator@123', note: 'Motin: waiting for admin verification' },
  { role: 'Admin', email: 'admin@krishihaat.com', password: 'Admin@123', note: 'Crops, verification, analytics' },
];

function AuthShell({ title, sub, children, aside }: { title: string; sub: ReactNode; children: ReactNode; aside: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
      <div className="rounded-[32px] bg-white p-7 ring-1 ring-line sm:p-10">
        <h1 className="font-display text-4xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted">{sub}</p>
        <div className="mt-8">{children}</div>
      </div>
      <div className="flex flex-col justify-center">{aside}</div>
    </div>
  );
}
const GoogleButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-semibold hover:border-dhan">
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
    Continue with Google
  </button>
);

/** After login: back to the page the user was opening (if their role may open it), else their dashboard. */
function afterLogin(u: PublicUser) {
  const r = takeReturnTo();
  go(r && (!r.startsWith('dashboard-') || r.startsWith(dashFor(u.role)) || r === 'dashboard-profile') ? r : dashFor(u.role));
}

export function Login() {
  const { setUser } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<{ email?: string; password?: string }>({});
  const submit = async (e: string, p: string) => {
    const er: typeof errs = {};
    if (!/^\S+@\S+\.\S+$/.test(e)) er.email = 'Enter a valid email address.';
    if (!p) er.password = 'Enter your password.';
    setErrs(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { const u = await api.login(e, p); setUser(u); toast('success', `Welcome, ${u.name.split(' ')[0]}.`); afterLogin(u); }
    catch (x) { toast('error', errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Login" sub={<>New here? <a href="#register" className="font-semibold text-dhan underline-offset-4 hover:underline">Create an account</a></>}
      aside={
        <div>
          <h2 className="font-display text-3xl font-semibold">Demo accounts</h2>
          <p className="mt-2 text-muted">Click one to log in and test that role.</p>
          <ul className="mt-6 space-y-3">
            {DEMO.map(d => (
              <li key={d.email}>
                <button disabled={busy} onClick={() => { setEmail(d.email); setPassword(d.password); submit(d.email, d.password); }}
                  className="flex w-full items-center justify-between gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-line transition hover:ring-dhan focus-visible:outline focus-visible:outline-2 focus-visible:outline-dhan disabled:opacity-60">
                  <span><span className="block font-semibold">{d.role}: {d.email}</span><span className="block text-sm text-muted">{d.note}</span></span>
                  <span className="shrink-0 text-xs text-muted">{d.password}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      }>
      <form className="space-y-4" noValidate onSubmit={e => { e.preventDefault(); submit(email.trim(), password); }}>
        <Field label="Email" error={errs.email}><Input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
        <Field label="Password" error={errs.password}><Input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Login</Button>
        <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <GoogleButton onClick={() => toast('info', 'Google login runs through BetterAuth in the real build. In this demo, use a demo account.')} />
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', password: '', phone: '', district: '', role: 'user', farmName: '' });
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.name.trim()) er.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!/^[0-9+\-\s]{10,}$/.test(f.phone.trim())) er.phone = 'Enter a valid phone number.';
    if (!f.district) er.district = 'Choose your district.';
    if (f.role === 'operator' && !f.farmName.trim()) er.farmName = 'Farm / group name is required.';
    if (!api.PASSWORD_RULES.every(r => r.test(f.password))) er.password = 'Password does not meet the rules below.';
    setErrs(er); if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const u = await api.register(f);
      setUser(u);
      toast('success', u.role === 'operator' ? 'Account created. An admin will verify your farm soon.' : 'Account created. Welcome to KrishiHaat.');
      go(dashFor(u.role));
    } catch (x) { toast('error', errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Create your account" sub={<>Already registered? <a href="#login" className="font-semibold text-dhan underline-offset-4 hover:underline">Login</a></>}
      aside={
        <div className="rounded-[32px] bg-dhan p-8 text-white">
          <Logo light />
          <p className="mt-6 font-display text-3xl font-semibold leading-snug">One place for the harvest, from the field to the city.</p>
          <ul className="mt-6 space-y-3 text-dhan-100">
            <li>Buyers pre-order in kg and pay with SSLCommerz.</li>
            <li>Farmer groups sell before harvest after a quick verification.</li>
            <li>Admin accounts are created by KrishiHaat, not here.</li>
          </ul>
        </div>
      }>
      <form className="space-y-4" noValidate onSubmit={submit}>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Account type</legend>
          <div className="grid grid-cols-2 gap-3">
            {[{ v: 'user', t: 'I want to buy', d: 'User (buyer)' }, { v: 'operator', t: 'I sell my harvest', d: 'Operator (farmer group)' }].map(o => (
              <label key={o.v} className={`cursor-pointer rounded-2xl p-4 ring-2 transition ${f.role === o.v ? 'bg-dhan-50 ring-dhan' : 'bg-white ring-line hover:ring-dhan/50'}`}>
                <input type="radio" name="role" className="sr-only" checked={f.role === o.v} onChange={() => set('role', o.v)} />
                <span className="block font-semibold">{o.t}</span><span className="mt-0.5 block text-xs text-muted">{o.d}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Full name" error={errs.name}><Input value={f.name} onChange={e => set('name', e.target.value)} autoComplete="name" /></Field>
        {f.role === 'operator' && <Field label="Farm / group name" error={errs.farmName}><Input value={f.farmName} onChange={e => set('farmName', e.target.value)} placeholder="e.g. Barind Mango Growers" /></Field>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errs.email}><Input type="email" value={f.email} onChange={e => set('email', e.target.value)} autoComplete="email" /></Field>
          <Field label="Phone" error={errs.phone}><Input value={f.phone} onChange={e => set('phone', e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" /></Field>
        </div>
        <Field label="District" error={errs.district}><Select value={f.district} onChange={e => set('district', e.target.value)}><option value="">Choose a district</option>{DISTRICTS.map(d => <option key={d}>{d}</option>)}</Select></Field>
        <Field label="Password" error={errs.password}><Input type="password" value={f.password} onChange={e => set('password', e.target.value)} autoComplete="new-password" /></Field>
        <ul className="grid gap-1 text-sm">
          {api.PASSWORD_RULES.map(r => { const ok = r.test(f.password); return (
            <li key={r.label} className={`flex items-center gap-2 ${ok ? 'text-dhan' : 'text-muted'}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>{ok ? <path d="M5 12l5 5 9-10" /> : <circle cx="12" cy="12" r="4" />}</svg>{r.label}
            </li>); })}
        </ul>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create account</Button>
      </form>
    </AuthShell>
  );
}
