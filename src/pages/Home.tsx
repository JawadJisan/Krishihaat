import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import * as api from '../lib/api';
import { go, money, useLoad } from '../lib/app';
import { BatchCard, setBatchFilter } from '../components/layout';
import { Button, CropArt, KgBar, Skeleton } from '../components/ui';

/** Hero illustration: a village with a river, a boat and a mustard field, drawn in SVG and animated with Motion. */
function VillageScene() {
  const reduce = useReducedMotion();
  const rise = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay, ease: 'easeOut' as const } });
  return (
    <svg viewBox="0 0 600 460" className="h-full w-full" role="img" aria-label="A Bangladeshi village field with a river, a boat and a mustard field">
      <defs><clipPath id="hero-clip"><rect width="600" height="460" rx="36" /></clipPath></defs>
      <g clipPath="url(#hero-clip)">
        <rect width="600" height="460" fill="#F6EED2" />
        <motion.circle cx="470" cy="110" r="46" fill="#F2B632" {...rise(0.1)} />
        <motion.g {...rise(0.2)}>
          <path d="M0 230c90-30 170-36 250-20s160 30 350-8v258H0z" fill="#9CBF74" />
          {[[60, 196], [96, 188], [520, 186], [560, 196]].map(([x, y], i) => (
            <g key={i}>
              <path d={`M${x} ${y + 40}V${y}`} stroke="#5B3E22" strokeWidth="4" />
              <path d={`M${x} ${y}c-18-4-30 2-36 12M${x} ${y}c18-4 30 2 36 12M${x} ${y}c-10-12-22-16-32-14M${x} ${y}c10-12 22-16 32-14`} stroke="#3F6E2E" strokeWidth="6" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <g transform="translate(400 176)">
            <path d="M0 34h66v34H0z" fill="#E8D6AE" />
            <path d="M-8 36L33 6l41 30z" fill="#8C8F92" />
            <rect x="26" y="46" width="14" height="22" fill="#6B4A2F" />
          </g>
        </motion.g>
        <motion.g {...rise(0.35)}>
          <path d="M0 272c120-14 220-10 330 6s180 18 270 4v178H0z" fill="#E5B92B" />
          {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={20 + i * 27} cy={284 + (i % 3) * 5} r="4" fill="#F7D65A" />)}
        </motion.g>
        <motion.g {...rise(0.5)}>
          <path d="M0 318c140-20 260-6 360 6s170 10 240-2v40c-90 14-170 12-260 0S120 340 0 354z" fill="#6FA6BC" />
          <path d="M60 336c40-6 80-6 120 0M300 338c40-4 80-4 120 2" stroke="#A9CEDB" strokeWidth="3" fill="none" strokeLinecap="round" />
          <motion.g animate={reduce ? undefined : { x: [0, 18, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}>
            <path d="M200 330h90l-14 14h-62z" fill="#5B3E22" />
            <path d="M244 330V286l32 40z" fill="#F4EBD6" stroke="#5B3E22" strokeWidth="2" />
          </motion.g>
        </motion.g>
        <motion.g {...rise(0.65)}>
          <path d="M0 360c150-16 300-14 450 0s100 8 150 4v96H0z" fill="#4F8A3A" />
          {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${10 + i * 20} 460c0-30 4-52 12-70M${16 + i * 20} 460c0-26 -6-44-14-58`} stroke="#3B6D2B" strokeWidth="3" fill="none" strokeLinecap="round" />)}
        </motion.g>
      </g>
    </svg>
  );
}

/** Small floating batch card on the hero. */
function HeroBatch() {
  return (
    <motion.div initial={{ opacity: 0, y: 30, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: -2 }} transition={{ type: 'spring', damping: 18, stiffness: 110, delay: 0.9 }}
      className="relative mx-auto -mt-10 w-[290px] rounded-3xl bg-white p-4 shadow-[0_30px_60px_-30px_rgba(30,42,27,.7)] ring-1 ring-line sm:absolute sm:-bottom-6 sm:right-6 sm:mt-0">
      <div className="flex items-center gap-3">
        <div className="h-14 w-20 shrink-0 overflow-hidden rounded-2xl"><CropArt name="Katarivog Rice" category="Rice & Grain" alt="Katarivog rice" /></div>
        <div className="min-w-0"><p className="truncate font-display text-lg font-semibold">Dinajpur Katarivog</p><p className="text-xs text-muted">Dinajpur Krishi Collective</p></div>
      </div>
      <div className="mt-3"><KgBar sold={560} total={800} animate /></div>
      <div className="mt-3 flex items-center justify-between text-sm"><span className="text-muted">Harvest in 16 days</span><span className="font-display text-lg font-semibold tnum">{money(95)}/kg</span></div>
    </motion.div>
  );
}

const STEPS = [
  ['Choose a harvest', 'Browse batches posted by verified farmer groups, with the harvest date and price per kg.'],
  ['Pre-order in kg', 'Book the amount you need before it is picked, from the minimum order up to what is left.'],
  ['Pay securely', 'Pay with bKash, Nagad, Rocket or card through SSLCommerz. Your kg is reserved at once.'],
  ['Delivered after harvest', 'The farmers harvest, pack and dispatch it to your door. Track every step in your dashboard.'],
];
const WHY = [
  { t: 'Fair price for farmers', d: 'No aratdar in between. Farmers know the demand before harvest and get paid on time.' },
  { t: 'Traceable to the field', d: 'Every batch shows the farm, the district and the harvest date.' },
  { t: 'Fresh, not stored for months', d: 'Produce moves from the field to your home within days of harvest.' },
];
const QUOTES = [
  { n: 'Nadia Islam', a: 'Dhanmondi', q: 'The Bombai lychee came in a bamboo basket two days after harvest. My mother said it tasted like her village in Dinajpur.' },
  { n: 'Rafiq Hasan', a: 'Chattogram', q: 'I booked 40 kg of Himsagar for the whole family. No formalin smell, and the price was lower than the market.' },
  { n: 'Tania Ahmed', a: 'Uttara', q: 'I like seeing how many kg are left. I booked my Chinigura for the winter before it sold out.' },
];

export default function Home() {
  const { data, loading } = useLoad(api.latestOpenBatches);
  const crops = useLoad(api.publicCrops);
  const counts = api.platformCounts();
  const [q, setQ] = useState('');
  return (
    <>
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_15%_20%,#EEF3E6,transparent_55%)]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div>
            <p className="font-medium text-dhan">সরাসরি কৃষকের মাঠ থেকে আপনার ঘরে</p>
            <h1 className="mt-3 font-display text-[44px] font-semibold leading-[1.05] tracking-tight sm:text-6xl">Pre-order this season's harvest, straight from the farmer.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">Rajshahi mangoes, Dinajpur Katarivog, Sundarbans honey and Padma hilsa. Book your kg before harvest and pay the farmer a fair price.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => setBatchFilter({})}>Browse harvests</Button>
              <Button size="lg" variant="outline" onClick={() => go('register')}>Sell your harvest</Button>
            </div>
            <form className="mt-6 flex max-w-lg items-center gap-2 rounded-full bg-white p-1.5 pl-5 ring-1 ring-line" onSubmit={e => { e.preventDefault(); setBatchFilter({ search: q }); }}>
              <label htmlFor="hero-q" className="sr-only">Search crops</label>
              <input id="hero-q" value={q} onChange={e => setQ(e.target.value)} placeholder="Search a crop, e.g. mango, honey, chinigura" className="h-10 flex-1 bg-transparent text-[15px] focus:outline-none" />
              <Button type="submit" variant="green">Search</Button>
            </form>
          </div>
          <div className="relative mx-auto w-full max-w-xl">
            <div className="aspect-[600/460] overflow-hidden rounded-[36px] ring-1 ring-line"><VillageScene /></div>
            <HeroBatch />
          </div>
        </div>
        <div className="stitch" />
      </section>

      {/* Dynamic section: the 6 latest open batches */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-medium text-dhan">এখন অর্ডার চলছে</p>
            <h2 className="mt-1 font-display text-4xl font-semibold tracking-tight">Open harvest batches</h2>
            <p className="mt-2 text-muted">The newest batches from verified farmer groups, still open for pre-order.</p>
          </div>
          <Button variant="outline" onClick={() => setBatchFilter({})}>See all batches</Button>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading || !data
            ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[420px]" />)
            : data.map((b, i) => (
              <motion.div key={b._id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ delay: (i % 3) * 0.08 }} whileHover={{ y: -4 }}>
                <BatchCard b={b} />
              </motion.div>
            ))}
        </div>
      </section>

      {/* Extra section 1 */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <h2 className="font-display text-4xl font-semibold tracking-tight">How KrishiHaat works</h2>
        <ol className="relative mt-10 grid gap-8 md:grid-cols-4">
          <div className="stitch absolute left-0 right-0 top-6 hidden md:block" aria-hidden />
          {STEPS.map(([t, d], i) => (
            <li key={t} className="relative">
              <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-dhan font-display text-xl font-semibold text-white ring-8 ring-khet">{i + 1}</span>
              <h3 className="mt-4 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Extra section 2 */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-medium text-dhan">মৌসুমের ফসল</p>
            <h2 className="mt-1 font-display text-4xl font-semibold tracking-tight">Crops in season</h2>
            <p className="mt-2 text-muted">Tap a crop to see its open batches.</p>
          </div>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {(crops.data || []).slice(0, 12).map(c => (
            <button key={c._id} onClick={() => setBatchFilter({ search: c.name.split(' ')[0] })} className="group overflow-hidden rounded-2xl bg-white text-left ring-1 ring-line transition hover:ring-dhan focus-visible:outline focus-visible:outline-2 focus-visible:outline-dhan">
              <div className="aspect-[4/3] overflow-hidden"><CropArt name={c.name} category={c.category} alt="" className="transition-transform group-hover:scale-105" /></div>
              <div className="p-3"><p className="font-semibold leading-tight">{c.name}</p><p className="mt-0.5 text-xs text-muted">{c.season}</p></div>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="grid gap-8 overflow-hidden rounded-[32px] bg-dhan p-8 text-white sm:p-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="font-medium text-shorshe">কেন কৃষকের কাছ থেকে কিনবেন</p>
            <h2 className="mt-2 font-display text-4xl font-semibold">Why buy from farmers</h2>
            <ul className="mt-8 space-y-6">
              {WHY.map(w => (
                <li key={w.t} className="flex gap-4">
                  <svg className="mt-1 shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E2A615" strokeWidth="2.5" aria-hidden><path d="M5 12l5 5 9-10" /></svg>
                  <div><p className="text-lg font-semibold">{w.t}</p><p className="mt-1 text-dhan-100">{w.d}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <dl className="grid grid-cols-2 gap-4 self-center">
            {([[counts.farms, 'verified farmer groups'], [counts.open, 'batches open now'], [counts.kgDelivered.toLocaleString('en-IN') + ' kg', 'delivered to homes'], [counts.districts, 'districts on KrishiHaat']] as const).map(([v, l]) => (
              <div key={l} className="rounded-3xl bg-white/10 p-6">
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-4xl font-semibold text-shorshe tnum">{v}</dd>
                <dd className="mt-1 text-dhan-100">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <h2 className="font-display text-4xl font-semibold tracking-tight">From our buyers</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {QUOTES.map(q => (
            <figure key={q.n} className="flex h-full flex-col rounded-3xl bg-white p-6 ring-1 ring-line">
              <svg width="34" height="26" viewBox="0 0 34 26" fill="#E2A615" aria-hidden><path d="M0 26V14C0 6 4 1 12 0l1 4c-4 1-6 4-6 8h6v14zm20 0V14c0-8 4-13 12-14l1 4c-4 1-6 4-6 8h6v14z" /></svg>
              <blockquote className="mt-4 flex-1 text-[16px] leading-relaxed">{q.q}</blockquote>
              <figcaption className="mt-5 text-sm"><span className="font-semibold">{q.n}</span><span className="text-muted">, {q.a}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[32px] border-2 border-dashed border-shorshe bg-shorshe-50 p-8 sm:p-10 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-3xl font-semibold">Grow it? Sell it before harvest.</h2>
            <p className="mt-2 max-w-xl text-muted">Register your farmer group, get verified, and take pre-orders for your next harvest with the money paid upfront.</p>
          </div>
          <Button size="lg" variant="green" onClick={() => go('register')}>Register as an operator</Button>
        </div>
      </section>
    </>
  );
}
