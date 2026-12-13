import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as api from '../lib/api';
import { askAssistant, hasModel, SUGGESTIONS, type ChatMsg } from '../lib/ai';
import { go, money, setReturnTo, useAuth } from '../lib/app';
import type { Batch } from '../lib/types';
import { PageHeader } from '../components/layout';
import { Button, CropArt } from '../components/ui';

/** A recommended batch inside the chat. */
function BatchChip({ id }: { id: string }) {
  const [b, setB] = useState<Batch | null>(null);
  useEffect(() => { api.getBatch(id).then(setB).catch(() => setB(null)); }, [id]);
  if (!b) return null;
  return (
    <button onClick={() => go('batch-' + b._id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left ring-1 ring-line transition hover:ring-dhan">
      <span className="h-12 w-16 shrink-0 overflow-hidden rounded-xl"><CropArt name={b.cropName} category={b.category} image={b.image} alt="" /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{b.title}</span><span className="block text-xs text-muted">{b.farmName}, {b.district} · {b.availableKg} kg left</span></span>
      <span className="pr-2 font-display font-semibold tnum">{money(b.pricePerKg)}<span className="text-xs font-normal text-muted">/kg</span></span>
    </button>
  );
}

const WELCOME: ChatMsg = { role: 'assistant', content: 'আসসালামু আলাইকুম! I am the KrishiHaat Harvest Assistant. Tell me what you want to buy, how many kg and your budget, and I will find open batches that fit.' };

export default function Assistant() {
  const { user } = useAuth();
  const [msgs, setMsgs] = useState<ChatMsg[]>([WELCOME]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'checking' | 'ai' | 'local'>('checking');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { hasModel().then(ok => setMode(ok ? 'ai' : 'local')); }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, busy]);
  const isBuyer = user?.role === 'user';
  const send = async (q: string) => {
    if (!q.trim() || busy) return;
    const next: ChatMsg[] = [...msgs, { role: 'user', content: q.trim() }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const a = await askAssistant(next.slice(-8));
      setMsgs([...next, { role: 'assistant', content: a.reply, batchIds: a.batchIds }]);
      if (a.source === 'local') setMode('local');
    } catch {
      setMsgs([...next, { role: 'assistant', content: 'Sorry, I could not answer just now. Please try again in a moment.' }]);
    } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader bn="এআই ফসল সহকারী" title="AI Harvest Assistant" sub="Ask in plain words. The assistant reads the batches that are open right now and recommends the ones that fit your need and budget." />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-10 sm:px-6 lg:grid-cols-[1fr_320px]">
        <section className="flex h-[620px] flex-col overflow-hidden rounded-[28px] bg-white ring-1 ring-line" aria-label="Chat with the assistant">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-shorshe font-display font-semibold text-ink">AI</span>
              <div><p className="font-semibold">Harvest Assistant</p>
                <p className="text-xs text-muted">{mode === 'ai' ? 'AI is on: answers use live batch data' : mode === 'local' ? 'Basic mode: AI is not available in this view' : 'Connecting…'}</p></div>
            </div>
            <button onClick={() => setMsgs(msgs.slice(0, 1))} className="text-sm font-medium text-dhan hover:underline">New chat</button>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto bg-khet/60 p-5" aria-live="polite">
            <AnimatePresence initial={false}>
              {msgs.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] ${m.role === 'user' ? 'rounded-3xl rounded-br-md bg-dhan px-4 py-3 text-white' : 'space-y-2'}`}>
                    {m.role === 'user' ? m.content : (<>
                      <p className="whitespace-pre-line rounded-3xl rounded-bl-md bg-white px-4 py-3 ring-1 ring-line">{m.content}</p>
                      {m.batchIds?.map(id => <BatchChip key={id} id={id} />)}
                    </>)}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {busy && (
              <div className="flex w-fit gap-1.5 rounded-3xl bg-white px-4 py-3 ring-1 ring-line" aria-label="Assistant is thinking">
                {[0, 1, 2].map(i => <motion.span key={i} className="h-2 w-2 rounded-full bg-dhan" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} />)}
              </div>
            )}
            <div ref={end} />
          </div>
          {isBuyer ? (
            <form onSubmit={e => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-line p-3">
              <label htmlFor="ai-q" className="sr-only">Your question</label>
              <input id="ai-q" value={text} onChange={e => setText(e.target.value)} placeholder="Ask about crops, kg, budget or district…" maxLength={400}
                className="h-11 flex-1 rounded-full border border-line px-4 focus:border-dhan focus:outline-none focus:ring-2 focus:ring-dhan/20" />
              <Button type="submit" variant="green" loading={busy} disabled={!text.trim()}>Send</Button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4 text-sm">
              <span className="text-muted">{user ? 'The assistant is for buyers. Log in with a user account to chat.' : 'Log in as a buyer to chat with the assistant.'}</span>
              {!user && <Button size="sm" onClick={() => { setReturnTo('ai-assistant'); go('login'); }}>Login</Button>}
            </div>
          )}
        </section>
        <aside className="space-y-5">
          <div className="rounded-[28px] bg-white p-5 ring-1 ring-line">
            <p className="font-display text-lg font-semibold">Try asking</p>
            <div className="mt-3 space-y-2">
              {SUGGESTIONS.map(s => <button key={s} disabled={!isBuyer || busy} onClick={() => send(s)} className="block w-full rounded-2xl bg-khet px-3 py-2 text-left text-sm hover:bg-dhan-50 disabled:cursor-not-allowed disabled:opacity-60">{s}</button>)}
            </div>
          </div>
          <div className="rounded-[28px] border-2 border-dashed border-shorshe bg-shorshe-50 p-5 text-sm leading-relaxed">
            <p className="font-semibold">How this works in your project</p>
            <p className="mt-1 text-muted">The client sends the question to <code className="rounded bg-white px-1">POST /api/ai/assistant</code>. The Express server adds a system instruction and the open batches from MongoDB, calls Gemini with the key from <code className="rounded bg-white px-1">.env</code>, and returns the reply.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
