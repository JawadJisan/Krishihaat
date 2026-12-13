// Site chrome: logo, demo bar, navbar, footer, batch card and page header.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as api from '../lib/api';
import { resetDB } from '../lib/db';
import { dashFor, go, money, useAuth, useHash, useToast } from '../lib/app';
import { CATEGORIES, type Batch, type CropCategory } from '../lib/types';
import { Avatar, Badge, Button, Confirm, CropArt, KgBar, SoldOut } from './ui';

export function LogoMark({ size = 34, light }: { size?: number; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <circle cx="20" cy="20" r="20" fill={light ? '#fff' : '#2F5D2B'} />
      <path d="M9 25h22l-3 7H12z" fill="#E2A615" />
      <path d="M20 24V11M20 17c-4-5-9-5-11-3 3 4 7 5 11 3zM20 14c4-5 9-5 11-3-3 4-7 5-11 3z" fill="none" stroke={light ? '#2F5D2B' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo({ light }: { light?: boolean }) {
  return (
    <a href="#home" className="flex items-center gap-2.5" aria-label="KrishiHaat home">
      <LogoMark light={light} />
      <span className="leading-none">
        <span className={`block font-display text-[22px] font-semibold ${light ? 'text-white' : 'text-dhan'}`}>KrishiHaat</span>
        <span className={`block text-[11px] ${light ? 'text-dhan-100' : 'text-muted'}`}>কৃষিহাট · মাঠ থেকে ঘরে</span>
      </span>
    </a>
  );
}

/** Opens /batches with a filter already set (used by the footer and home sections). */
export function setBatchFilter(f: { search?: string; category?: CropCategory | ''; district?: string }) {
  try { sessionStorage.setItem('kh_filters', JSON.stringify({ search: '', category: '', district: '', sort: 'newest', page: 1, ...f })); } catch { /* ignore */ }
  go('batches');
}

function DemoBar() {
  const toast = useToast();
  const { signOut } = useAuth();
  const [ask, setAsk] = useState(false);
  return (
    <div className="bg-dhan-800 text-[13px] text-dhan-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 sm:px-6">
        <span>Demo build. SSLCommerz runs in sandbox mode and your changes are saved in this browser only.</span>
        <button onClick={() => setAsk(true)} className="font-semibold text-white underline decoration-shorshe decoration-2 underline-offset-4">Reset demo data</button>
      </div>
      <Confirm open={ask} onClose={() => setAsk(false)} title="Reset demo data?" confirmLabel="Reset data" danger
        body="All crops, batches, orders, payments and accounts go back to the original sample data, and you are logged out."
        onConfirm={() => { resetDB(); signOut(); setAsk(false); toast('success', 'Demo data reset.'); go('home'); setTimeout(() => location.reload(), 300); }} />
    </div>
  );
}

export function Navbar() {
  const { user, signOut } = useAuth();
  const hash = useHash();
  const toast = useToast();
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setMenu(false); setMobile(false); }, [hash]);
  useEffect(() => {
    const on = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener('mousedown', on);
    return () => document.removeEventListener('mousedown', on);
  }, []);
  const links = [{ to: 'home', label: 'Home' }, { to: 'batches', label: 'Harvest Batches' }, { to: 'ai-assistant', label: 'AI Assistant' }, { to: 'about', label: 'About' }];
  const active = (to: string) => hash === to || (to === 'batches' && hash.startsWith('batch-'));
  return (
    <header className="sticky top-0 z-50">
      <DemoBar />
      <div className="border-b border-line bg-khet/90 backdrop-blur">
        <nav className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6" aria-label="Main">
          <Logo />
          <ul className="hidden items-center gap-1 lg:flex">
            {links.map(l => (
              <li key={l.to}>
                <a href={'#' + l.to} aria-current={active(l.to) ? 'page' : undefined}
                  className={`relative rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors ${active(l.to) ? 'bg-dhan text-white' : 'text-ink/80 hover:bg-dhan-50 hover:text-dhan'}`}>
                  {l.label}
                  {l.to === 'ai-assistant' && <span className={`ml-1.5 rounded-full px-1.5 text-[10px] font-bold ${active(l.to) ? 'bg-shorshe text-ink' : 'bg-shorshe-100 text-[#7a5600]'}`}>AI</span>}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            {user ? (
              <div className="relative" ref={ref}>
                <button onClick={() => setMenu(m => !m)} aria-expanded={menu} aria-haspopup="menu" className="flex items-center gap-2 rounded-full p-0.5 pr-2 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-dhan">
                  <Avatar name={user.name} image={user.image} size={38} />
                  <svg width="12" height="12" viewBox="0 0 12 12" className="text-muted" aria-hidden><path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
                </button>
                <AnimatePresence>
                  {menu && (
                    <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                      className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_40px_-18px_rgba(30,42,27,.5)]">
                      <div className="border-b border-line px-4 py-3">
                        <p className="truncate font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                        <div className="mt-2"><Badge v={user.role} /></div>
                      </div>
                      <a role="menuitem" href={'#' + dashFor(user.role)} className="block px-4 py-2.5 text-sm hover:bg-khet">Dashboard</a>
                      <a role="menuitem" href="#dashboard-profile" className="block px-4 py-2.5 text-sm hover:bg-khet">Profile</a>
                      <button role="menuitem" onClick={() => { signOut(); toast('success', 'Logged out.'); go('home'); }} className="block w-full border-t border-line px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50">Logout</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button variant="ghost" onClick={() => go('login')}>Login</Button>
                <Button onClick={() => go('register')}>Register</Button>
              </div>
            )}
            <button className="rounded-full p-2 text-ink lg:hidden" aria-label="Open menu" aria-expanded={mobile} onClick={() => setMobile(m => !m)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">{mobile ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
            </button>
          </div>
        </nav>
        <AnimatePresence>
          {mobile && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden border-t border-line lg:hidden">
              <div className="space-y-1 px-4 py-3">
                {links.map(l => <a key={l.to} href={'#' + l.to} className={`block rounded-xl px-3 py-2 font-medium ${active(l.to) ? 'bg-dhan text-white' : ''}`}>{l.label}</a>)}
                {!user && (
                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" className="flex-1" onClick={() => go('login')}>Login</Button>
                    <Button className="flex-1" onClick={() => go('register')}>Register</Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

// the new X logo, not the old Twitter bird
const XLogo = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>;
const FbLogo = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z" /></svg>;
const YtLogo = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15V9l5.7 3z" /></svg>;

export function Footer() {
  const socials = [
    { icon: <XLogo />, label: 'KrishiHaat on X', href: 'https://x.com' },
    { icon: <FbLogo />, label: 'KrishiHaat on Facebook', href: 'https://facebook.com' },
    { icon: <YtLogo />, label: 'KrishiHaat on YouTube', href: 'https://youtube.com' },
  ];
  return (
    <footer className="mt-24 bg-dhan-800 text-dhan-100">
      <div className="stitch opacity-80" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed">Pre-order the season's harvest straight from Bangladeshi farmer groups. Fair price for the farmer, fresh food for you.</p>
          <div className="mt-5 flex gap-2">
            {socials.map(s => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-shorshe hover:text-ink">{s.icon}</a>)}
          </div>
        </div>
        <div>
          <h3 className="font-display text-lg font-semibold text-white">Explore</h3>
          <ul className="mt-3 space-y-2 text-[15px]">
            <li><a href="#home" className="hover:text-white">Home</a></li>
            <li><a href="#batches" className="hover:text-white">Harvest batches</a></li>
            <li><a href="#ai-assistant" className="hover:text-white">AI Harvest Assistant</a></li>
            <li><a href="#register" className="hover:text-white">Sell your harvest</a></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg font-semibold text-white">Crops</h3>
          <ul className="mt-3 space-y-2 text-[15px]">
            {CATEGORIES.map(c => <li key={c}><button onClick={() => setBatchFilter({ category: c })} className="hover:text-white">{c}</button></li>)}
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg font-semibold text-white">Contact</h3>
          <ul className="mt-3 space-y-2 text-[15px]">
            <li>hello@krishihaat.com</li>
            <li>+880 1700-445566</li>
            <li>Krishi Khamar Sarak, Farmgate, Dhaka 1215</li>
            <li className="text-dhan-100/80">Every day, 9 am to 8 pm</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-sm text-dhan-100/80 sm:px-6">© {new Date().getFullYear()} KrishiHaat. Built as the Assignment 10 reference demo for Programming Hero.</p>
      </div>
    </footer>
  );
}

const shortDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
/** The same card is used on Home and /batches, so every card is equal in size. */
export function BatchCard({ b }: { b: Batch }) {
  const sold = api.soldKg(b);
  const soldOut = b.availableKg <= 0;
  const blocker = api.orderBlocker(b);
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-line transition-shadow hover:shadow-[0_24px_44px_-26px_rgba(47,93,43,.7)]">
      <div className="relative aspect-[16/9] overflow-hidden">
        <CropArt name={b.cropName} category={b.category} image={b.image} alt={b.title} className="transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold">{b.cropName}</span>
        <span className="absolute right-3 top-3">{soldOut ? <SoldOut /> : b.status !== 'open' ? <Badge v={b.status} /> : null}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[19px] font-semibold leading-snug">{b.title}</h3>
        <p className="mt-1 text-sm text-muted">{b.farmName}</p>
        <dl className="mt-3 grid grid-cols-2 gap-y-1 text-[13px] text-muted">
          <div className="flex items-center gap-1.5"><dt className="sr-only">District</dt>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg><dd>{b.district}</dd></div>
          <div className="flex items-center gap-1.5"><dt className="sr-only">Harvest date</dt>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg><dd>{shortDate(b.harvestDate)}</dd></div>
        </dl>
        <div className="mt-4"><KgBar sold={sold} total={b.totalKg} /></div>
        <div className="mt-auto flex items-end justify-between pt-5">
          <p className="text-sm text-muted"><span className="font-display text-2xl font-semibold text-ink tnum">{money(b.pricePerKg)}</span>/kg</p>
          <Button size="sm" variant="green" onClick={() => go('batch-' + b._id)}>View details</Button>
        </div>
        {blocker && !soldOut && b.status === 'open' && <p className="mt-2 text-xs text-muted">{blocker}</p>}
      </div>
    </article>
  );
}

export function PageHeader({ title, sub, bn, children }: { title: string; sub?: string; bn?: string; children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden border-b border-line bg-dhan-50">
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 70c200-30 400-30 600-8s400 20 600-6v44H0z" fill="#DCE7CF" />
        <path d="M0 86c240-20 480-16 700 0s340 12 500-4v18H0z" fill="#C6D9B2" />
      </svg>
      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {bn && <p className="font-medium text-dhan">{bn}</p>}
        <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        {sub && <p className="mt-3 max-w-2xl text-lg text-muted">{sub}</p>}
        {children}
      </div>
    </div>
  );
}
