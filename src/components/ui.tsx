// Small UI kit: buttons, form fields, badges, crop art, progress bar, modal, skeletons.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { BatchStatus, CropCategory, OrderStatus, PaymentStatus, TxStatus } from '../lib/types';

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'green' | 'outline' | 'ghost' | 'danger' | 'soft'; size?: 'sm' | 'md' | 'lg'; loading?: boolean };
export function Button({ variant = 'primary', size = 'md', loading, className = '', children, disabled, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-shorshe text-ink hover:bg-shorshe-600 hover:text-white shadow-[0_6px_14px_-8px_rgba(196,140,8,.9)]',
    green: 'bg-dhan text-white hover:bg-dhan-700',
    outline: 'border border-line bg-white text-ink hover:border-dhan hover:text-dhan',
    ghost: 'text-dhan hover:bg-dhan-50',
    danger: 'bg-red-700 text-white hover:bg-red-800',
    soft: 'bg-dhan-50 text-dhan hover:bg-dhan-100',
  }[variant];
  const s = { sm: 'h-8 px-3 text-[13px]', md: 'h-10 px-4 text-[15px]', lg: 'h-12 px-6 text-base' }[size];
  return (
    <button {...rest} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dhan disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}{children}
    </button>
  );
}

// ---------- form fields ----------
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-semibold text-red-700">{error}</span>}
    </label>
  );
}
const fieldCls = 'w-full rounded-xl border border-line bg-white px-3 text-[15px] text-ink placeholder:text-muted/70 focus:border-dhan focus:outline-none focus:ring-2 focus:ring-dhan/20 disabled:bg-khet disabled:text-muted';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${fieldCls} h-11 ${p.className || ''}`} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${fieldCls} min-h-[110px] py-2.5 ${p.className || ''}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${fieldCls} h-11 pr-8 ${p.className || ''}`} />;

// ---------- badges ----------
const pill = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset';
const B: Record<string, string> = {
  open: 'bg-dhan-50 text-dhan ring-dhan-100', dispatched: 'bg-nodi-100 text-nodi ring-nodi-100', delivered: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  cancelled: 'bg-red-50 text-red-700 ring-red-200', confirmed: 'bg-shorshe-100 text-[#7a5600] ring-shorshe-100', pending: 'bg-slate-100 text-slate-600 ring-slate-200',
  failed: 'bg-slate-100 text-slate-600 ring-slate-200', paid: 'bg-dhan text-white ring-dhan', unpaid: 'bg-white text-muted ring-line', refund_pending: 'bg-red-50 text-red-700 ring-red-200',
  VALID: 'bg-dhan-50 text-dhan ring-dhan-100', FAILED: 'bg-red-50 text-red-700 ring-red-200', CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-200',
  user: 'bg-nodi-100 text-nodi ring-nodi-100', operator: 'bg-shorshe-100 text-[#7a5600] ring-shorshe-100', admin: 'bg-ink text-white ring-ink',
};
const LABEL: Record<string, string> = { refund_pending: 'Refund pending', user: 'User', operator: 'Operator', admin: 'Admin', VALID: 'Valid', FAILED: 'Failed', CANCELLED: 'Cancelled' };
export const Badge = ({ v }: { v: BatchStatus | OrderStatus | PaymentStatus | TxStatus | string }) => <span className={`${pill} ${B[v] || B.pending}`}>{LABEL[v] || v[0].toUpperCase() + v.slice(1)}</span>;
export const SoldOut = () => <span className={`${pill} bg-ink text-shorshe ring-ink`}>Sold out</span>;

export function Avatar({ name, image, size = 36 }: { name: string; image?: string; size?: number }) {
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return image
    ? <img src={image} alt={name} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover ring-2 ring-white" />
    : <span style={{ width: size, height: size, fontSize: size * 0.38 }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-dhan font-display font-semibold text-white ring-2 ring-white">{initials}</span>;
}

// ---------- crop illustration ----------
export const CAT_BG: Record<CropCategory, [string, string]> = {
  Fruit: ['#F6E7B8', '#E9C766'], Vegetable: ['#DDEBCB', '#A9C98A'], 'Rice & Grain': ['#EFE4C4', '#D6BF7E'],
  Fish: ['#D6E7EE', '#9CC3D3'], 'Honey & Dairy': ['#F5DDB0', '#E0AE52'], Spice: ['#F3D3C6', '#D98B70'],
};
const INK = '#2B2A1F';
/** A simple line drawing for each crop, used when an operator does not upload a photo. */
function CropGlyph({ name, category }: { name: string; category: CropCategory }) {
  const n = name.toLowerCase();
  const line = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
  return n.includes("lychee") ? (
    <g {...line}>
      {[
        [170, 120],
        [215, 105],
        [235, 150],
        [190, 160],
        [150, 160],
      ].map(([a, o], s) => (
        <g key={s}>
          <circle cx={a} cy={o} r="24" fill="#C8423A" />
          <path d={`M${a - 10} ${o - 6}l6 4M${a + 4} ${o + 8}l5-3M${a - 4} ${o - 14}l3 5`} strokeWidth={2} stroke="#7d1f1a" />
        </g>
      ))}
      <path d="M200 60c-6 18-10 32-12 46M200 60c10 10 22 20 34 30" fill="none" />
      <path d="M200 62c18-16 40-18 56-10-14 14-36 18-56 10z" fill="#5E8C3A" />
    </g>
  ) : n.includes("mango") ? (
    <g {...line}>
      <path d="M140 130c0-48 46-78 86-66 42 12 50 62 26 96-26 36-112 34-112-30z" fill={n.includes("langra") ? "#8DB24A" : "#E7B53A"} />
      <path d="M226 66c4-14 12-24 24-30" fill="none" />
      <path d="M244 40c22-6 44 0 56 14-22 8-44 6-56-14z" fill="#5E8C3A" />
      <path d="M170 120c10 22 34 34 58 30" fill="none" strokeWidth={2} opacity=".5" />
    </g>
  ) : n.includes("hilsa") || category === "Fish" ? (
    <g {...line}>
      <path d="M100 120c40-44 130-52 196 0-66 52-156 44-196 0z" fill="#C9D7DD" />
      <path d="M296 120l40-30v60z" fill="#AFC2CA" />
      <circle cx="140" cy="112" r="6" fill={INK} />
      <path d="M170 96c10 16 10 32 0 48M200 92c12 18 12 38 0 56M230 94c10 16 10 34 0 52" fill="none" strokeWidth={2} opacity=".45" />
    </g>
  ) : n.includes("honey") ? (
    <g {...line}>
      <path d="M150 80h100v20c14 10 14 70 0 86H150c-14-16-14-76 0-86z" fill="#E9A72B" />
      <rect x="146" y="64" width="108" height="20" rx="6" fill="#8A5A2B" />
      <path d="M170 120l14-8 14 8v16l-14 8-14-8zM198 136l14-8 14 8v16l-14 8-14-8z" fill="#F5C860" strokeWidth={2.5} />
    </g>
  ) : n.includes("khejur") || /\bgur\b/.test(n) ? (
    <g {...line}>
      <path d="M140 100c0-20 120-20 120 0 18 50-6 90-60 90s-78-40-60-90z" fill="#B86B3A" />
      <ellipse cx="200" cy="98" rx="60" ry="12" fill="#7A3E1C" />
      <path d="M160 130c26 10 54 10 80 0" fill="none" strokeWidth={2} opacity=".5" />
      <path d="M248 40c-4 20 4 40-4 56" fill="none" stroke="#6E8C3A" />
      <path d="M248 40c18-10 34-8 44 2-14 8-30 8-44-2z" fill="#5E8C3A" />
    </g>
  ) : n.includes("chili") ? (
    <g {...line}>
      {[0, 1, 2].map((a) => (
        <path d={`M${150 + a * 30} ${70 + a * 6}c-6 40 6 84 50 104-34-6-62-40-66-100z`} fill={["#C0352B", "#A92B22", "#D4492F"][a]} key={a} />
      ))}
      <path d="M150 70c-6-10-2-20 8-24M180 76c-4-12 2-20 10-22M210 82c-2-12 4-20 12-20" fill="none" stroke="#4E7A2E" />
    </g>
  ) : n.includes("potato") ? (
    <g {...line}>
      <ellipse cx="170" cy="130" rx="46" ry="34" fill="#C9A06A" />
      <ellipse cx="232" cy="118" rx="40" ry="30" fill="#D5AE78" />
      <circle cx="160" cy="122" r="3" fill={INK} />
      <circle cx="186" cy="140" r="3" fill={INK} />
      <circle cx="236" cy="110" r="3" fill={INK} />
    </g>
  ) : category === "Rice & Grain" ? (
    <g {...line}>
      <path
        d="M200 190V70M200 120c-20-24-26-48-22-66M200 120c20-24 26-48 22-66M200 150c-28-24-38-52-34-74M200 150c28-24 38-52 34-74"
        fill="none"
        stroke="#6B5A1F"
      />
      {Array.from(
        {
          length: 10,
        },
        (a, o) => (
          <ellipse
            cx={o % 2 ? 222 + (o % 3) * 4 : 178 - (o % 3) * 4}
            cy={64 + o * 9}
            rx="5"
            ry="9"
            fill="#E3C46A"
            strokeWidth={2}
            transform={`rotate(${o % 2 ? 30 : -30} ${o % 2 ? 222 : 178} ${64 + o * 9})`}
            key={o}
          />
        ),
      )}
      <path d="M180 190h40" />
    </g>
  ) : (
    <g {...line}>
      <circle cx="200" cy="112" r="46" fill="#F3EEDC" />
      {[
        [180, 100],
        [210, 96],
        [196, 124],
        [222, 120],
        [172, 126],
      ].map(([a, o], s) => (
        <circle cx={a} cy={o} r="13" fill="#FFF8E8" strokeWidth={2} key={s} />
      ))}
      <path d="M150 140c-20-10-30-40-16-62 20 6 32 30 30 54M250 140c20-10 30-40 16-62-20 6-32 30-30 54" fill="#5E8C3A" />
      <path d="M160 158c26 18 54 18 80 0" fill="#4E7A2E" />
    </g>
  );
}

/** Shows the uploaded photo, or a drawn field scene with the crop when there is no photo. */
export function CropArt({ name, category, image, className = '', alt }: { name: string; category: CropCategory; image?: string; className?: string; alt: string }) {
  if (image) return <img src={image} alt={alt} className={`h-full w-full object-cover ${className}`} />;
  const [sky, field] = CAT_BG[category];
  return (
    <svg viewBox="0 0 400 230" role="img" aria-label={alt} preserveAspectRatio="xMidYMid slice" className={`h-full w-full ${className}`}>
      <rect width="400" height="230" fill={sky} />
      <path d="M0 175c70-18 130-16 200-4s140 12 200-6v65H0z" fill={field} opacity=".7" />
      <path d="M0 200c80-14 150-10 220 0s130 8 180-4v34H0z" fill={field} />
      <circle cx="330" cy="50" r="24" fill="#fff" opacity=".55" />
      <CropGlyph name={name} category={category} />
      <path d="M12 12h376v206H12z" fill="none" stroke={INK} strokeOpacity=".18" strokeWidth="2" strokeDasharray="7 6" />
    </svg>
  );
}

/** Kg booked out of total kg. */
export function KgBar({ sold, total, animate }: { sold: number; total: number; animate?: boolean }) {
  const pct = total ? Math.min(100, Math.round((sold / total) * 100)) : 0;
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-dhan-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Kg booked">
        <motion.div className={`h-full rounded-full ${pct >= 100 ? 'bg-maati' : 'bg-shorshe'}`} initial={animate ? { width: 0 } : false} animate={{ width: `${pct}%` }} transition={{ duration: 1.4, ease: 'easeOut', delay: 0.4 }} />
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted tnum"><span>{sold.toLocaleString('en-IN')} kg booked</span><span>{(total - sold).toLocaleString('en-IN')} kg left</span></div>
    </div>
  );
}

// ---------- modal + confirm ----------
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/50 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={e => e.target === e.currentTarget && onClose()}>
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 rounded-full p-2 text-muted hover:bg-khet hover:text-ink"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export function Confirm({ open, title, body, confirmLabel, danger, onConfirm, onClose }: { open: boolean; title: string; body: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => Promise<void> | void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="text-[15px] leading-relaxed text-muted">{body}</div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Keep it</Button>
        <Button variant={danger ? 'danger' : 'green'} loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

// ---------- loading + empty ----------
export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`animate-pulse rounded-2xl bg-dhan-100/70 ${className}`} />;
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <svg width="70" height="60" viewBox="0 0 70 60" fill="none" stroke="#2F5D2B" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
        <path d="M10 50h50M18 50c0-14 8-24 17-24s17 10 17 24" /><path d="M35 26V8M35 16c-6-6-12-6-16-4 4 6 10 6 16 4zM35 12c6-6 12-6 16-4-4 6-10 6-16 4z" />
      </svg>
      <h3 className="mt-4 font-display text-xl font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ---------- image upload (stored as a resized data URL; the real project uploads to imgbb / Cloudinary) ----------
async function fileToDataUrl(file: File, max = 900) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG or WebP).');
  if (file.size > 8 * 1024 * 1024) throw new Error('Image must be smaller than 8 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read that image.')); i.src = url; });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}
export function ImageUpload({ value, onChange, label, round, onError }: { value: string; onChange: (v: string) => void; label: string; round?: boolean; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-4">
      <div className={`flex shrink-0 items-center justify-center overflow-hidden bg-khet ring-1 ring-line ${round ? 'h-20 w-20 rounded-full' : 'h-24 w-36 rounded-2xl'}`}>
        {value ? <img src={value} alt="Preview" className="h-full w-full object-cover" /> : <span className="px-2 text-center text-xs text-muted">No image yet</span>}
      </div>
      <div>
        <label className="inline-flex h-10 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink hover:border-dhan hover:text-dhan focus-within:outline focus-within:outline-2 focus-within:outline-dhan">
          {busy ? 'Uploading…' : value ? 'Replace image' : label}
          <input type="file" accept="image/*" className="sr-only" onChange={async e => {
            const f = e.target.files?.[0]; e.target.value = '';
            if (!f) return;
            setBusy(true);
            try { await new Promise(r => setTimeout(r, 400)); onChange(await fileToDataUrl(f, round ? 320 : 900)); }
            catch (x) { onError(x instanceof Error ? x.message : 'Upload failed.'); } finally { setBusy(false); }
          }} />
        </label>
        <p className="mt-1.5 text-xs text-muted">Optional. Without a photo, the crop illustration is used.</p>
      </div>
    </div>
  );
}
