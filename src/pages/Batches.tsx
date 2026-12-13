import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import * as api from '../lib/api';
import { useLoad } from '../lib/app';
import { CATEGORIES } from '../lib/types';
import { BatchCard, PageHeader } from '../components/layout';
import { Button, EmptyState, Input, Select, Skeleton } from '../components/ui';

// Challenge 1 + 3: search, filter, sort and pagination all go to the API (server side), 9 per page.
type F = { search: string; category: string; district: string; sort: string; page: number };
const DEF: F = { search: '', category: '', district: '', sort: 'newest', page: 1 };
const read = (): F => { try { return { ...DEF, ...JSON.parse(sessionStorage.getItem('kh_filters') || '{}') }; } catch { return DEF; } };

export default function Batches() {
  const [f, setF] = useState<F>(read);
  const [typed, setTyped] = useState(f.search);
  useEffect(() => { try { sessionStorage.setItem('kh_filters', JSON.stringify(f)); } catch { /* ignore */ } }, [f]);
  // debounce the search box
  useEffect(() => { const t = setTimeout(() => setF(x => (x.search === typed ? x : { ...x, search: typed, page: 1 })), 350); return () => clearTimeout(t); }, [typed]);
  const { data, loading } = useLoad(() => api.listBatches({ ...f, limit: 9 }), [f.search, f.category, f.district, f.sort, f.page]);
  const page = (p: number) => { setF(x => ({ ...x, page: p })); document.getElementById('batch-list')?.scrollIntoView({ behavior: 'smooth' }); };
  const set = (k: keyof F, v: string) => setF(x => ({ ...x, [k]: v, page: 1 }));
  const districts = api.batchDistricts();
  const clear = () => { setTyped(''); setF(DEF); };
  return (
    <>
      <PageHeader bn="ফসলের তালিকা" title="Harvest batches" sub="Every open batch from verified farmer groups. Book your kg before it sells out.">
        <div className="mt-8 grid gap-3 rounded-3xl bg-white p-3 ring-1 ring-line md:grid-cols-[2fr_1fr_1fr_1fr]">
          <label className="relative block"><span className="sr-only">Search batches</span>
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <Input value={typed} onChange={e => setTyped(e.target.value)} placeholder="Search by batch or crop name" className="pl-10" /></label>
          <label><span className="sr-only">Category</span><Select value={f.category} onChange={e => set('category', e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</Select></label>
          <label><span className="sr-only">District</span><Select value={f.district} onChange={e => set('district', e.target.value)}><option value="">All districts</option>{districts.map(d => <option key={d}>{d}</option>)}</Select></label>
          <label><span className="sr-only">Sort</span><Select value={f.sort} onChange={e => set('sort', e.target.value)}><option value="newest">Newest first</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="harvest">Harvest date: soonest</option></Select></label>
        </div>
      </PageHeader>
      <section id="batch-list" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-10 sm:px-6">
        <div className="mb-6 flex min-h-[32px] flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite">{data ? `${data.total} open ${data.total === 1 ? 'batch' : 'batches'}${data.totalPages > 1 ? `, page ${data.page} of ${data.totalPages}` : ''}` : 'Loading batches'}</p>
          {(f.search || f.category || f.district || f.sort !== 'newest') && (
            <div className="flex flex-wrap items-center gap-2">
              {([['search', f.search && `“${f.search}”`], ['category', f.category], ['district', f.district]] as const).filter(([, v]) => v).map(([k, v]) => (
                <button key={k} onClick={() => { if (k === 'search') setTyped(''); set(k, ''); }} aria-label={`Remove filter ${v}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-dhan-50 py-1 pl-3 pr-2 text-sm font-semibold text-dhan ring-1 ring-dhan-100 hover:bg-dhan-100">{v}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>))}
              <Button size="sm" variant="ghost" onClick={clear}>Clear all</Button>
            </div>)}
        </div>
        {loading && !data ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[420px]" />)}</div>
          : data && data.batches.length === 0 ? <EmptyState title="No batches match" body="Try another crop or district, or clear the filters to see every open batch." action={<Button variant="green" onClick={clear}>Clear filters</Button>} />
          : data && (<>
            <div className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-50' : ''}`}>
              {data.batches.map(b => <motion.div key={b._id} layout whileHover={{ y: -4 }}><BatchCard b={b} /></motion.div>)}
            </div>
            {data.totalPages > 1 && (
              <nav className="mt-10 flex items-center justify-center gap-1" aria-label="Pagination">
                <Button size="sm" variant="outline" disabled={data.page === 1} onClick={() => page(data.page - 1)}>Previous</Button>
                {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(p => <button key={p} aria-current={p === data.page ? 'page' : undefined} onClick={() => page(p)} className={`h-8 min-w-8 rounded-full px-2 text-sm font-semibold ${p === data.page ? 'bg-dhan text-white' : 'hover:bg-white'}`}>{p}</button>)}
                <Button size="sm" variant="outline" disabled={data.page === data.totalPages} onClick={() => page(data.page + 1)}>Next</Button>
              </nav>
            )}
          </>)}
      </section>
    </>
  );
}
