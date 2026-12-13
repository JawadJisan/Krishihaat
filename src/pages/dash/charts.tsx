// Shared dashboard charts. Category colours are fixed per category (checked for colour-blind separation),
// so a crop category keeps the same colour on every chart.
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CropCategory } from '../../lib/types';

export const CAT_COLOR: Record<CropCategory, string> = {
  Fruit: '#D99A0B', Vegetable: '#3D7A35', 'Rice & Grain': '#A8692E', Fish: '#1F80B8', 'Honey & Dairy': '#7E5BA8', Spice: '#C4572B',
};
export const STATUS_COLOR: Record<string, string> = {
  confirmed: '#D99A0B', dispatched: '#1F80B8', delivered: '#3D7A35', cancelled: '#C0392B', failed: '#94A08C',
};
const tip = { borderRadius: 14, border: '1px solid #D5DDC8', fontSize: 13, boxShadow: '0 8px 24px -12px rgba(30,42,27,.25)' };
const tk = (n: number) => (n >= 1000 ? `৳${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `৳${n}`);

/** Buckets dated rows into the last `months` calendar months (oldest first). Same idea as $group by { $month }. */
export function byMonth<T>(rows: T[], date: (r: T) => string, value: (r: T) => number, months = 8) {
  const now = new Date();
  const out = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, month: d.toLocaleDateString('en-GB', { month: 'short' }), full: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), value: 0 };
  });
  rows.forEach(r => { const d = new Date(date(r)); const b = out.find(x => x.key === `${d.getFullYear()}-${d.getMonth()}`); if (b) b.value += value(r); });
  return out;
}

/** Monthly bars; the current month is yellow. */
export function TrendChart({ data, label, money = true, height = 240 }: { data: { month: string; full: string; value: number }[]; label: string; money?: boolean; height?: number }) {
  if (!data.some(d => d.value)) return <p className="py-16 text-center text-sm text-muted">Nothing to show yet.</p>;
  const fmt = (v: number) => (money ? `৳${Math.round(v).toLocaleString('en-IN')}` : `${v.toLocaleString('en-IN')} kg`);
  return (
    <div style={{ height }} role="img" aria-label={`${label} by month: ${data.map(d => `${d.full} ${fmt(d.value)}`).join(', ')}`}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E3EADB" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5F6B57' }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5F6B57' }} tickFormatter={v => (money ? tk(Number(v)) : `${v}`)} width={50} />
          <Tooltip cursor={{ fill: '#2F5D2B0f' }} contentStyle={tip}
            labelFormatter={(_, p) => (p?.[0]?.payload as { full?: string })?.full || ''} formatter={v => [fmt(Number(v)), label]} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={38}>
            {data.map((d, i) => <Cell key={d.month} fill={i === data.length - 1 ? '#D99A0B' : '#3D7A35'} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Donut({ data, center, sub, money = true }: { data: { name: string; value: number; color: string }[]; center: string; sub: string; money?: boolean }) {
  const [hi, setHi] = useState<number | null>(null);
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!total) return <p className="py-16 text-center text-sm text-muted">Nothing to show yet.</p>;
  const fmt = (v: number) => (money ? `৳${Math.round(v).toLocaleString('en-IN')}` : `${v.toLocaleString('en-IN')} kg`);
  const h = hi !== null ? data[hi] : null;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
      <div className="relative mx-auto h-[180px] w-[180px]">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={60} outerRadius={86} paddingAngle={data.length > 1 ? 2 : 0} stroke="#fff" strokeWidth={2} cornerRadius={4}
              onMouseEnter={(_, i) => setHi(i)} onMouseLeave={() => setHi(null)} isAnimationActive>
              {data.map((d, i) => <Cell key={d.name} fill={d.color} opacity={hi === null || hi === i ? 1 : 0.35} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-xl font-semibold tnum leading-tight">{h ? fmt(h.value) : center}</span>
          <span className="mt-0.5 max-w-[100px] text-xs text-muted">{h ? h.name : sub}</span>
        </div>
      </div>
      <ul className="space-y-2">
        {data.map((d, i) => (
          <li key={d.name} onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)} className={`flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition-colors ${hi === i ? 'bg-khet' : ''}`}>
            <span className="h-3 w-3 shrink-0 rounded-[4px]" style={{ background: d.color }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{d.name}</span>
            <span className="font-semibold tnum">{fmt(d.value)}</span>
            <span className="w-10 text-right text-xs text-muted tnum">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One horizontal bar split into segments, with a legend that carries the counts. */
export function SegmentBar({ data }: { data: { name: string; value: number; color: string }[] }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const shown = data.filter(d => d.value > 0);
  if (!total) return <p className="py-8 text-center text-sm text-muted">Nothing to show yet.</p>;
  return (
    <div>
      <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded-full" role="img" aria-label={shown.map(d => `${d.name} ${d.value}`).join(', ')}>
        {shown.map(d => <div key={d.name} title={`${d.name}: ${d.value}`} className="h-full transition-[width] duration-700 first:rounded-l-full last:rounded-r-full" style={{ width: `${(d.value / total) * 100}%`, background: d.color }} />)}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {data.map(d => (
          <li key={d.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: d.color }} aria-hidden /><span className="text-muted">{d.name}</span><span className="ml-auto font-semibold tnum">{d.value}</span></li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal bars for a short ranked list (top crops, top batches). */
export function RankBars({ data, unit = 'kg' }: { data: { name: string; value: number; color?: string; sub?: string }[]; unit?: 'kg' | 'money' }) {
  const max = Math.max(1, ...data.map(d => d.value));
  if (!data.length) return <p className="py-8 text-center text-sm text-muted">Nothing to show yet.</p>;
  return (
    <ul className="space-y-3.5">
      {data.map(d => (
        <li key={d.name}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate font-medium">{d.name}{d.sub && <span className="ml-1.5 text-xs text-muted">{d.sub}</span>}</span>
            <span className="font-semibold tnum">{unit === 'kg' ? `${d.value.toLocaleString('en-IN')} kg` : `৳${Math.round(d.value).toLocaleString('en-IN')}`}</span></div>
          <div className="h-2.5 rounded-full bg-khet"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(d.value / max) * 100}%`, background: d.color || '#3D7A35' }} /></div>
        </li>
      ))}
    </ul>
  );
}
