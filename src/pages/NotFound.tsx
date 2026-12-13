import { go } from '../lib/app';
import type { Role } from '../lib/types';
import { Button } from '../components/ui';

export default function NotFound({ title = 'This field is empty', body = 'The page or batch you are looking for is not here. It may have been removed.' }: { title?: string; body?: string }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center">
      <svg width="260" height="150" viewBox="0 0 260 150" aria-hidden>
        <path d="M0 120c60-14 120-14 180-4s60 10 80 6v28H0z" fill="#C6D9B2" />
        <path d="M128 118V50" stroke="#5B3E22" strokeWidth="5" />
        <path d="M96 58h64M110 58l-14 28M146 58l14 28" stroke="#5B3E22" strokeWidth="5" strokeLinecap="round" />
        <circle cx="128" cy="40" r="14" fill="#E2A615" />
        <path d="M118 70h20v26h-20z" fill="#2F5D2B" />
        <text x="184" y="78" fontFamily="Fraunces, serif" fontSize="40" fontWeight="600" fill="#2F5D2B">404</text>
      </svg>
      <p className="mt-6 font-medium text-dhan">পৃষ্ঠাটি খুঁজে পাওয়া যায়নি</p>
      <h1 className="mt-2 font-display text-4xl font-semibold">{title}</h1>
      <p className="mt-3 text-lg text-muted">{body}</p>
      <div className="mt-8 flex gap-3">
        <Button onClick={() => go('home')}>Back to home</Button>
        <Button variant="outline" onClick={() => go('batches')}>Browse batches</Button>
      </div>
    </div>
  );
}

/** Shown when a user opens another role's dashboard route. */
export function Forbidden({ role }: { role: Role }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
      <p className="font-medium text-dhan">Error 403</p>
      <h1 className="mt-2 font-display text-4xl font-semibold">This area is for {role === 'admin' ? 'admins' : role === 'operator' ? 'operators' : 'buyers'}</h1>
      <p className="mt-3 text-lg text-muted">Your account cannot open this page. Go to your own dashboard instead.</p>
      <div className="mt-8"><Button onClick={() => go('dashboard')}>Open my dashboard</Button></div>
    </div>
  );
}
