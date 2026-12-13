import { go } from '../lib/app';
import { PageHeader } from '../components/layout';
import { Badge, Button } from '../components/ui';

const ROLES = [
  { t: 'Buyers', bn: 'ক্রেতা', d: ['Browse open harvest batches', 'Pre-order the kg they need', 'Pay with SSLCommerz', 'Track orders until delivery'] },
  { t: 'Farmer groups', bn: 'কৃষক দল', d: ['Get verified by KrishiHaat', 'Post harvest batches with price and kg', 'See every buyer of a batch', 'Dispatch, deliver, or cancel a failed harvest'] },
  { t: 'KrishiHaat team', bn: 'অ্যাডমিন', d: ['Keep the crop list up to date', 'Verify farmer groups', 'Watch batches and transactions', 'See platform analytics'] },
];

export default function About() {
  return (
    <>
      <PageHeader bn="আমাদের কথা" title="How KrishiHaat works" sub="Farmers sell their harvest before it is picked. Buyers get it fresh, at a fair price, straight from the field." />
      <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <section className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <h2 className="font-display text-3xl font-semibold">Every batch follows the same path</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-muted">A batch takes pre-orders while it is open. When the harvest is packed, the farmers mark it dispatched, then delivered. If a flood or storm ruins the harvest, they cancel it and every paid order is marked for a refund.</p>
          </div>
          <div className="rounded-[28px] bg-white p-6 ring-1 ring-line sm:p-8">
            {[['open', 'Taking pre-orders. Buyers book kg and pay.'], ['dispatched', 'Harvested, packed and on the way.'], ['delivered', 'Reached every buyer of the batch.'], ['cancelled', 'Harvest failed. Paid orders get a refund.']].map(([s, d]) => (
              <div key={s} className="grid grid-cols-[110px_1fr] items-center gap-4 border-b border-line py-3 last:border-0"><span><Badge v={s} /></span><span className="text-[15px]">{d}</span></div>
            ))}
          </div>
        </section>
        <section className="mt-20">
          <h2 className="font-display text-3xl font-semibold">Who does what</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ROLES.map(r => (
              <div key={r.t} className="rounded-3xl bg-white p-6 ring-1 ring-line">
                <p className="text-sm font-medium text-dhan">{r.bn}</p>
                <h3 className="font-display text-2xl font-semibold">{r.t}</h3>
                <ul className="mt-4 space-y-2.5 text-[15px] text-ink/85">{r.d.map(x => <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-shorshe" />{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
        <div className="mt-14 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => go('batches')}>Browse harvests</Button>
          <Button size="lg" variant="outline" onClick={() => go('register')}>Create an account</Button>
        </div>
      </div>
    </>
  );
}
