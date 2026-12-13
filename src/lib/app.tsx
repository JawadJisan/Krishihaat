// Hash router, auth context and toasts shared by the whole app.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as api from './api';
import type { PublicUser, Role } from './types';

// ---------- router ----------
export function useHash() {
  const read = () => (typeof location !== 'undefined' && location.hash.slice(1)) || 'home';
  const [hash, setHash] = useState(read);
  useEffect(() => {
    const on = () => { setHash(read()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}
export function go(route: string) {
  if (location.hash.slice(1) === route) { window.dispatchEvent(new HashChangeEvent('hashchange')); return; }
  location.hash = route;
}
export const dashFor = (role: Role) => `dashboard-${role}`;

let returnTo: string | null = null;
export const setReturnTo = (r: string | null) => { returnTo = r; try { r ? sessionStorage.setItem('kh_return', r) : sessionStorage.removeItem('kh_return'); } catch { /* ignore */ } };
export const takeReturnTo = () => { let r = returnTo; try { r = r || sessionStorage.getItem('kh_return'); } catch { /* ignore */ } setReturnTo(null); return r; };

// ---------- auth ----------
interface AuthCtx { user: PublicUser | null; setUser: (u: PublicUser | null) => void; signOut: () => void }
const Auth = createContext<AuthCtx>({ user: null, setUser: () => {}, signOut: () => {} });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => api.currentUser());
  const signOut = useCallback(() => { api.logout(); setUser(null); }, []);
  useEffect(() => {
    // a 401 from any API call logs the user out
    const on = () => { setUser(null); };
    window.addEventListener('kh-unauthorized', on);
    return () => window.removeEventListener('kh-unauthorized', on);
  }, []);
  return <Auth.Provider value={{ user, setUser, signOut }}>{children}</Auth.Provider>;
}
export const useAuth = () => useContext(Auth);

// ---------- toasts ----------
type ToastKind = 'success' | 'error' | 'info';
const ToastCtx = createContext<(kind: ToastKind, text: string) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; kind: ToastKind; text: string }[]>([]);
  const push = useCallback((kind: ToastKind, text: string) => {
    const id = Date.now() + Math.random();
    setItems(x => [...x, { id, kind, text }]);
    setTimeout(() => setItems(x => x.filter(t => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" role="status" aria-live="polite">
        <AnimatePresence>
          {items.map(t => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}
              className={`flex items-start gap-3 rounded-xl border bg-white px-4 py-3 text-sm shadow-[0_10px_30px_-12px_rgba(16,42,46,.35)] ${t.kind === 'error' ? 'border-red-200' : t.kind === 'success' ? 'border-emerald-200' : 'border-line'}`}>
              <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${t.kind === 'error' ? 'bg-red-500' : t.kind === 'success' ? 'bg-emerald-500' : 'bg-dhan'}`} />
              <span className="text-ink">{t.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// ---------- data loading ----------
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<api.ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fn().then(d => { if (alive) { setData(d); setError(null); } })
      .catch(e => {
        const err = e instanceof api.ApiError ? e : new api.ApiError(500, String(e));
        if (err.status === 401) window.dispatchEvent(new Event('kh-unauthorized'));
        if (alive) setError(err);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick(t => t + 1), setData };
}

// ---------- formatting ----------
export const money = (n: number) => `৳${Math.round(n).toLocaleString('en-IN')}`;
export const kg = (n: number) => `${n.toLocaleString('en-IN')} kg`;
export const fmtDate = (s: string) => new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
