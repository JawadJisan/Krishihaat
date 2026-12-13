// AI features of the demo.
// On claude.ai the artifact can call a model through window.claude ("sample"). Anywhere else (e.g. Vercel)
// that is not available, so both features fall back to a local keyword matcher / template.
// In the students' real project this is POST /api/ai/... on the Express server with the Gemini key in .env.
import { aiBatchContext, cropsForAI } from './api';

type Sample = ((prompt: string, opts?: Record<string, unknown>) => Promise<{ text: string }>) & {
  json: (prompt: string, opts?: Record<string, unknown>) => Promise<{ reply?: string; batchIds?: string[] }>;
};
declare global { interface Window { claude?: { use?: (name: string) => Promise<Sample> } } }

let samplePromise: Promise<Sample | null> | null = null;
function getSample() {
  if (!samplePromise) samplePromise = (async () => { try { return window.claude?.use ? await window.claude.use('sample') : null; } catch { return null; } })();
  return samplePromise;
}

export interface ChatMsg { role: 'user' | 'assistant'; content: string; batchIds?: string[] }
export interface AssistantAnswer { reply: string; batchIds: string[]; source: 'ai' | 'local' }

const SYSTEM = `You are "KrishiHaat Harvest Assistant", a friendly helper on KrishiHaat, a Bangladeshi platform where buyers pre-order harvest batches directly from farmer groups.
Rules:
- Only talk about KrishiHaat, crops, harvest batches, ordering, storage and simple recipes. Politely decline anything else.
- Recommend ONLY batches from the JSON list below. Never invent batches, prices or farms.
- Prices are in BDT (৳) per kg. An order costs quantity x pricePerKg + deliveryCharge, and must be at least minOrderKg and at most availableKg.
- If the user gives a budget or quantity, check it against the batch and say if it fits.
- Keep replies short (under 120 words), warm and practical. You may add one short Bangla phrase.
Respond as JSON: {"reply": string, "batchIds": string[]} where batchIds are the ids of up to 3 recommended batches (empty if none).`;

/** Harvest Assistant chatbot: system instruction + the open batches from the database go with the prompt. */
export async function askAssistant(history: ChatMsg[]): Promise<AssistantAnswer> {
  const batches = aiBatchContext();
  const sample = await getSample();
  if (sample) {
    try {
      const convo = history.map(m => `${m.role === 'user' ? 'Buyer' : 'Assistant'}: ${m.content}`).join('\n');
      const prompt = `${SYSTEM}\n\nToday: ${new Date().toISOString().slice(0, 10)}\nOpen batches (JSON):\n${JSON.stringify(batches)}\n\nConversation so far:\n${convo}\n\nWrite the assistant's next reply as JSON.`;
      const out = await sample.json(prompt, { modelTier: 'quick', cache: false });
      const ids = (out.batchIds || []).filter(id => batches.some(b => b.id === id)).slice(0, 3);
      if (out.reply) return { reply: String(out.reply), batchIds: ids, source: 'ai' };
    } catch (e) {
      if ((e as { code?: string }).code === 'rate_limited') return { reply: 'The assistant is busy right now. Please try again in a minute.', batchIds: [], source: 'local' };
    }
  }
  return localAssistant(history[history.length - 1]?.content || '', batches);
}

/** Keyword fallback: crop words, district, kg and budget are matched against the open batches. */
function localAssistant(text: string, batches: ReturnType<typeof aiBatchContext>): AssistantAnswer {
  const q = text.toLowerCase();
  const kgMatch = q.match(/(\d+)\s*(kg|কেজি)/);
  const budgetMatch = q.match(/(?:৳|tk|taka|bdt|budget|under)\s*(\d[\d,]*)/);
  const words = ['mango', 'langra', 'himsagar', 'lychee', 'rice', 'chinigura', 'katarivog', 'hilsa', 'fish', 'honey', 'gur', 'jaggery', 'chili', 'vegetable', 'potato'].filter(w => q.includes(w));
  let list = batches.filter(b => words.length === 0 || words.some(w => `${b.title} ${b.crop} ${b.category}`.toLowerCase().includes(w === 'jaggery' ? 'gur' : w === 'fish' ? 'hilsa' : w)));
  const district = batches.map(b => b.district).find(d => q.includes(d.toLowerCase()));
  if (district) list = list.filter(b => b.district === district);
  const kgWanted = kgMatch ? Number(kgMatch[1]) : 0;
  if (kgWanted) list = list.filter(b => b.availableKg >= kgWanted && b.minOrderKg <= kgWanted);
  const budget = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) : 0;
  if (budget && kgWanted) list = list.filter(b => kgWanted * b.pricePerKg + b.deliveryCharge <= budget);
  list = list.sort((a, b) => a.pricePerKg - b.pricePerKg).slice(0, 3);
  if (!list.length) return { reply: 'I could not find an open batch that matches that. Try another crop, a smaller quantity, or browse all harvest batches.', batchIds: [], source: 'local' };
  const lines = list.map(b => `${b.title} from ${b.farm} (${b.district}) at ৳${b.pricePerKg}/kg${kgWanted ? `, about ৳${(kgWanted * b.pricePerKg + b.deliveryCharge).toLocaleString('en-IN')} for ${kgWanted} kg with delivery` : ''}`);
  return { reply: `Here ${list.length === 1 ? 'is a batch' : 'are batches'} that fit: ${lines.join('; ')}.`, batchIds: list.map(b => b.id), source: 'local' };
}

/** "Write with AI" on the Add Batch form. */
export async function writeBatchDescription(i: { crop: string; district: string; farm: string; keywords: string }) {
  const sample = await getSample();
  if (sample) {
    try {
      const out = await sample(`Write a product description for a harvest batch on KrishiHaat, a Bangladeshi farm-to-home pre-order platform.
Crop: ${i.crop}. District: ${i.district}. Farm/group: ${i.farm}. Seller notes: ${i.keywords || 'none'}.
Known crops: ${JSON.stringify(cropsForAI())}.
Rules: 2 to 3 short sentences, under 60 words, honest and specific (how it is grown, packed, delivered), no prices, no emojis, no made-up certifications. Return only the description text.`, { modelTier: 'quick', cache: false });
      if (out.text.trim()) return { text: out.text.trim().replace(/^"|"$/g, ''), source: 'ai' as const };
    } catch { /* fall back below */ }
  }
  const notes = i.keywords.trim() ? ` ${i.keywords.trim().replace(/\.?$/, '.')}` : '';
  return { text: `Fresh ${i.crop} from ${i.farm} in ${i.district}, harvested at the right time and packed on the day it ships.${notes} Delivered straight from our farmers to your door.`, source: 'local' as const };
}

export const SUGGESTIONS = [
  'I need 10 kg of aromatic rice for a wedding in Dhaka',
  'Which honey batch is open and how much for 2 kg?',
  'Suggest something from Rajshahi under ৳3,000',
  'How should I store Khejur Gur at home?',
];

/** True when a model is available (on claude.ai). */
export const hasModel = async () => !!(await getSample());
