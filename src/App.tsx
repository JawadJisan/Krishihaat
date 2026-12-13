// Hash routes (e.g. #batches, #batch-b01, #dashboard-user-orders) so the site works as one static file.
// In the students' Next.js project these are the App Router routes from the requirement doc.
import { Component, useEffect, useState, type ReactNode } from 'react';
import { AuthProvider, dashFor, go, setReturnTo, ToastProvider, useAuth, useHash } from './lib/app';
import type { Role } from './lib/types';
import { Footer, Navbar } from './components/layout';
import Home from './pages/Home';
import Batches from './pages/Batches';
import BatchDetails from './pages/BatchDetails';
import About from './pages/About';
import Assistant from './pages/Assistant';
import { Login, Register } from './pages/Auth';
import { Gateway, PaymentFailed, PaymentSuccess } from './pages/Payment';
import NotFound, { Forbidden } from './pages/NotFound';
import { UserOrders, UserOverview, UserPayments } from './pages/dash/User';
import { AddBatch, BatchOrders, MyBatches, OperatorOverview } from './pages/dash/Operator';
import { AdminBatches, AdminCrops, AdminOverview, AdminTransactions, AdminUsers } from './pages/dash/Admin';
import Profile from './pages/dash/Profile';

const DASH: Record<string, { role: Role | 'any'; el: () => ReactNode }> = {
  'dashboard-user': { role: 'user', el: () => <UserOverview /> },
  'dashboard-user-orders': { role: 'user', el: () => <UserOrders /> },
  'dashboard-user-payments': { role: 'user', el: () => <UserPayments /> },
  'dashboard-operator': { role: 'operator', el: () => <OperatorOverview /> },
  'dashboard-operator-add-batch': { role: 'operator', el: () => <AddBatch /> },
  'dashboard-operator-my-batches': { role: 'operator', el: () => <MyBatches /> },
  'dashboard-admin': { role: 'admin', el: () => <AdminOverview /> },
  'dashboard-admin-crops': { role: 'admin', el: () => <AdminCrops /> },
  'dashboard-admin-users': { role: 'admin', el: () => <AdminUsers /> },
  'dashboard-admin-batches': { role: 'admin', el: () => <AdminBatches /> },
  'dashboard-admin-transactions': { role: 'admin', el: () => <AdminTransactions /> },
  'dashboard-profile': { role: 'any', el: () => <Profile /> },
};

function Redirect({ to }: { to: string }) { useEffect(() => { go(to); }, [to]); return null; }
/** Login and Register are for logged-out visitors only. */
function GuestOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [first] = useState(user);
  useEffect(() => { if (first) go(dashFor(first.role)); }, [first]);
  return first ? null : <>{children}</>;
}
function Site({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen flex-col"><Navbar /><main className="flex-1">{children}</main><Footer /></div>;
}

function Router() {
  const hash = useHash();
  const { user } = useAuth();
  // protected routes: a logged-out user goes to login and comes back after
  if ((hash.startsWith('dashboard') || hash.startsWith('checkout-') || hash.startsWith('payment-')) && !user) { setReturnTo(hash); return <Redirect to="login" />; }
  if (hash === 'dashboard') return <Redirect to={dashFor(user!.role)} />;
  const d = DASH[hash];
  if (d) return d.role === 'any' || d.role === user!.role ? <>{d.el()}</> : <Site><Forbidden role={d.role} /></Site>;
  if (hash.startsWith('dashboard-operator-batch-')) return user!.role === 'operator' ? <BatchOrders key={hash} id={hash.slice(25)} /> : <Site><Forbidden role="operator" /></Site>;
  if (hash.startsWith('dashboard')) return <Site><NotFound /></Site>;
  if (hash.startsWith('checkout-')) return user!.role === 'user' ? <Gateway tranId={hash.slice(9)} /> : <Site><Forbidden role="user" /></Site>;

  let page: ReactNode;
  if (hash === 'home') page = <Home />;
  else if (hash === 'batches') page = <Batches />;
  else if (hash.startsWith('batch-')) page = <BatchDetails key={hash} id={hash.slice(6)} />;
  else if (hash === 'about') page = <About />;
  else if (hash === 'ai-assistant') page = <Assistant />;
  else if (hash === 'login') page = <GuestOnly><Login /></GuestOnly>;
  else if (hash === 'register') page = <GuestOnly><Register /></GuestOnly>;
  else if (hash.startsWith('payment-')) {
    if (user!.role !== 'user') page = <Forbidden role="user" />;
    else if (hash.startsWith('payment-success-')) page = <PaymentSuccess tranId={hash.slice(16)} />;
    else if (hash.startsWith('payment-fail-')) page = <PaymentFailed tranId={hash.slice(13)} />;
    else if (hash.startsWith('payment-cancel-')) page = <PaymentFailed tranId={hash.slice(15)} cancelled />;
    else page = <NotFound />;
  } else page = <NotFound />;
  return <Site>{page}</Site>;
}

class ErrorBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="font-medium text-dhan">Something broke</p>
        <h1 className="mt-2 font-display text-4xl font-semibold">This page hit an error</h1>
        <p className="mt-3 text-muted">{this.state.err.message}</p>
        <button className="mt-8 rounded-full bg-shorshe px-5 py-2.5 font-semibold" onClick={() => { this.setState({ err: null }); go('home'); }}>Back to home</button>
      </div>
    );
  }
}

export default function App() {
  return <ErrorBoundary><ToastProvider><AuthProvider><Router /></AuthProvider></ToastProvider></ErrorBoundary>;
}
