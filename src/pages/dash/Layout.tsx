import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { go, useAuth, useHash, useToast } from '../../lib/app';
import type { Role } from '../../lib/types';
import { Logo, LogoMark } from '../../components/layout';
import { Avatar, Badge } from '../../components/ui';

const I = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  bag: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></>,
  plus: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" /></>,
  sprout: <><path d="M12 21v-9" /><path d="M12 12c-4-6-9-6-10-4 2 5 6 6 10 4zM12 10c3-6 8-7 10-5-2 5-6 7-10 5z" /></>,
  leaf: <path d="M5 19c0-9 6-15 15-15 0 9-6 15-15 15zM5 19l8-8" />,
  users: <><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 8M22 21c0-3-1.5-5-4-5.7" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
};
type Item = { to: string; label: string; icon: keyof typeof I; match?: string };
/** The sidebar menu changes with the logged-in role. */
export const MENUS: Record<Role, Item[]> = {
  user: [{ to: 'dashboard-user', label: 'Overview', icon: 'home' }, { to: 'dashboard-user-orders', label: 'My orders', icon: 'bag' }, { to: 'dashboard-user-payments', label: 'Payment history', icon: 'card' }],
  operator: [{ to: 'dashboard-operator', label: 'Overview', icon: 'home' }, { to: 'dashboard-operator-add-batch', label: 'Add a batch', icon: 'plus' }, { to: 'dashboard-operator-my-batches', label: 'My batches', icon: 'sprout', match: 'dashboard-operator-batch-' }],
  admin: [{ to: 'dashboard-admin', label: 'Overview', icon: 'home' }, { to: 'dashboard-admin-crops', label: 'Manage crops', icon: 'leaf' }, { to: 'dashboard-admin-users', label: 'Manage users', icon: 'users' }, { to: 'dashboard-admin-batches', label: 'All batches', icon: 'grid' }, { to: 'dashboard-admin-transactions', label: 'Transactions', icon: 'card' }],
};
const Icon = ({ k }: { k: keyof typeof I }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{I[k]}</svg>;

export default function DashLayout({ children, title, sub, actions }: { children: ReactNode; title: string; sub?: string; actions?: ReactNode }) {
  const { user, signOut } = useAuth();
  const hash = useHash();
  const toast = useToast();
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('kh_collapsed') === '1'; } catch { return false; } });
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [hash]);
  useEffect(() => { try { localStorage.setItem('kh_collapsed', collapsed ? '1' : '0'); } catch { /* ignore */ } }, [collapsed]);
  if (!user) return null;
  const items: Item[] = [...MENUS[user.role], { to: 'dashboard-profile', label: 'Profile', icon: 'user' }];
  const Nav = ({ mini }: { mini?: boolean }) => (
    <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Dashboard">
      {items.map(it => { const on = hash === it.to || (!!it.match && hash.startsWith(it.match)); return (
        <a key={it.to} href={'#' + it.to} title={mini ? it.label : undefined} aria-current={on ? 'page' : undefined}
          className={`relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-medium transition-colors ${on ? 'bg-white/10 text-white' : 'text-dhan-100/85 hover:bg-white/5 hover:text-white'} ${mini ? 'justify-center' : ''}`}>
          {on && <motion.span layoutId="side-on" className="absolute left-0 top-2 h-[calc(100%-16px)] w-1 rounded-r bg-shorshe" />}<Icon k={it.icon} />{!mini && it.label}
        </a>); })}
    </nav>
  );
  const Bottom = ({ mini }: { mini?: boolean }) => (
    <div className="space-y-1 border-t border-white/10 p-3">
      <a href="#home" title="Back to site" className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-dhan-100/85 hover:bg-white/5 hover:text-white ${mini ? 'justify-center' : ''}`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>{!mini && 'Back to site'}</a>
      <button title="Logout" onClick={() => { signOut(); toast('success', 'Logged out.'); go('home'); }} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-dhan-100/85 hover:bg-white/5 hover:text-white ${mini ? 'justify-center' : ''}`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>{!mini && 'Logout'}</button>
    </div>
  );
  return (
    <div className="flex min-h-screen bg-khet">
      <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col bg-dhan-800 transition-[width] duration-300 lg:flex ${collapsed ? 'w-[78px]' : 'w-64'}`}>
        <div className={`flex h-[72px] items-center px-5 ${collapsed ? 'justify-center px-0' : ''}`}>{collapsed ? <a href="#home" aria-label="KrishiHaat home"><LogoMark light /></a> : <Logo light />}</div>
        <div className="stitch mx-4 mb-4 opacity-70" />
        <div className="flex flex-1 flex-col overflow-y-auto"><Nav mini={collapsed} /></div>
        <Bottom mini={collapsed} />
      </aside>
      <AnimatePresence>{drawer && (<>
        <motion.div className="fixed inset-0 z-40 bg-ink/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
        <motion.aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-dhan-800 lg:hidden" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', damping: 28, stiffness: 300 }}>
          <div className="flex h-[72px] items-center px-5"><Logo light /></div><div className="mt-2 flex flex-1 flex-col"><Nav /></div><Bottom />
        </motion.aside></>)}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button onClick={() => setDrawer(true)} className="rounded-full p-2 hover:bg-khet lg:hidden" aria-label="Open menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
            <button onClick={() => setCollapsed(c => !c)} className="hidden rounded-full p-2 text-muted hover:bg-khet hover:text-ink lg:block" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></svg></button>
            <a href="#home" className="text-sm text-muted hover:text-dhan">Home</a>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block"><p className="text-sm font-semibold leading-tight">{user.name}</p><p className="text-xs text-muted">{user.role === 'operator' ? user.farmName : user.email}</p></div>
            <Badge v={user.role} /><a href="#dashboard-profile" aria-label="Your profile"><Avatar name={user.name} image={user.image} size={38} /></a>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-4xl font-semibold tracking-tight">{title}</h1>{sub && <p className="mt-1 text-muted">{sub}</p>}</div>{actions}</div>
          {children}
        </main>
      </div>
    </div>
  );
}
