import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Skeleton } from '../../components/ui';

export function Stat({ label, value, note, accent }: { label: string; value: ReactNode; note?: string; accent?: boolean }) {
  return (
    <div className={`rounded-3xl p-5 ring-1 ${accent ? 'bg-dhan text-white ring-dhan' : 'bg-white ring-line'}`}>
      <p className={`text-sm ${accent ? 'text-dhan-100' : 'text-muted'}`}>{label}</p>
      <p className={`mt-2 font-display text-3xl font-semibold tnum ${accent ? 'text-shorshe' : ''}`}>{value}</p>
      {note && <p className={`mt-1 text-xs ${accent ? 'text-dhan-100' : 'text-muted'}`}>{note}</p>}
    </div>
  );
}
export const StatGrid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{children}</div>;
export const StatGrid2 = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 content-start gap-4">{children}</div>;
export const StatSkeleton = () => <StatGrid>{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</StatGrid>;
export function Panel({ title, sub, children, action }: { title: string; sub?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-display text-xl font-semibold">{title}</h2>{sub && <p className="text-sm text-muted">{sub}</p>}</div>{action}</div>
      {children}
    </section>
  );
}
export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; label: string; count?: number }[] }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-line" role="tablist">
      {options.map(o => <button key={o.v} role="tab" aria-selected={value === o.v} onClick={() => onChange(o.v)} className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${value === o.v ? 'bg-dhan text-white' : 'text-muted hover:text-ink'}`}>
        {o.label}{o.count !== undefined && <span className={`ml-1.5 text-xs tnum ${value === o.v ? 'text-dhan-100' : 'text-muted'}`}>{o.count}</span>}</button>)}
    </div>
  );
}
export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl bg-white ring-1 ring-line">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead><tr className="border-b border-line bg-dhan-50/70">{head.map(h => <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold text-muted">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line/70">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}
export const Td = ({ children, className = '' }: { children: ReactNode; className?: string }) => <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
export const TableSkeleton = () => <div className="space-y-2">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>;

/** Admin chart: revenue by crop category ($group by category, $sum). */
export function RevenueChart({ data }: { data: { category: string; revenue: number }[] }) {
  if (!data.length) return <p className="py-16 text-center text-sm text-muted">No revenue yet.</p>;
  return (
    <div className="h-[280px]">
      <ResponsiveContainer><BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#E3EADB" />
        <XAxis dataKey="category" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5F6B57' }} interval={0} />
        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5F6B57' }} tickFormatter={v => `৳${Math.round(Number(v) / 1000)}k`} width={48} />
        <Tooltip cursor={{ fill: '#2F5D2B0f' }} formatter={v => [`৳${Number(v).toLocaleString('en-IN')}`, 'Revenue']} contentStyle={{ borderRadius: 14, border: '1px solid #D5DDC8', fontSize: 13 }} />
        <Bar dataKey="revenue" fill="#2F5D2B" radius={[8, 8, 0, 0]} maxBarSize={56} />
      </BarChart></ResponsiveContainer>
    </div>
  );
}
