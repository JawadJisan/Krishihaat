// Mock REST API. Every function works like an Express route: it checks the token and role first
// (verifyToken / verifyRole / verifyVerifiedOperator, the same idea as the Challenge 2 middlewares), then reads or writes the DB.
import { loadDB, saveDB, tran, uid } from './db';
import type { Batch, BatchStatus, CropCategory, Crop, Order, Payment, PublicUser, TxStatus, User } from './types';

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
const wait = (ms = 260) => new Promise(r => setTimeout(r, ms + Math.random() * 160));
const pub = (u: User): PublicUser => { const { password: _p, ...rest } = u; return rest; };
const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);

// ---------- token (JWT-like) ----------
const TOKEN_KEY = 'krishihaat_token';
const SECRET = 'krishihaat-demo';
let memToken: string | null = null;
const sign = (payload: string) => { let h = 0; for (const ch of payload + SECRET) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
const makeToken = (email: string) => { const p = btoa(JSON.stringify({ email, exp: Date.now() + 6048e5 })); return `eyJhbGciOiJIUzI1NiJ9.${p}.${sign(p)}`; };
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return memToken; } };
function setToken(t: string | null) { memToken = t; try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } }

/** verifyToken: no or invalid token -> 401 */
function verifyToken(): User {
  const t = getToken();
  if (!t) throw new ApiError(401, 'Unauthorized: please log in.');
  const [, p, s] = t.split('.');
  if (!p || sign(p) !== s) throw new ApiError(401, 'Unauthorized: invalid token.');
  const data = JSON.parse(atob(p)) as { email: string; exp: number };
  if (data.exp < Date.now()) { setToken(null); throw new ApiError(401, 'Your session expired. Log in again.'); }
  const u = loadDB().users.find(x => x.email === data.email);
  if (!u) throw new ApiError(401, 'Unauthorized: account not found.');
  return u;
}
/** verifyUser / verifyOperator / verifyAdmin: wrong role -> 403 */
function verifyRole(role: User['role']) { const u = verifyToken(); if (u.role !== role) throw new ApiError(403, `Forbidden: only ${role}s can do this.`); return u; }
function verifyVerifiedOperator() { const u = verifyRole('operator'); if (!u.isVerified) throw new ApiError(403, 'Your account is waiting for admin verification.'); return u; }

// ---------- auth ----------
export const PASSWORD_RULES = [
  { test: (p: string) => p.length >= 6, label: 'At least 6 characters' },
  { test: (p: string) => /[A-Z]/.test(p), label: 'One uppercase letter' },
  { test: (p: string) => /[a-z]/.test(p), label: 'One lowercase letter' },
];
export async function register(i: { name: string; email: string; password: string; phone: string; district: string; role: string; farmName: string }) {
  await wait();
  const db = loadDB();
  const email = i.email.trim().toLowerCase();
  if (!i.name.trim() || !email || !i.phone.trim() || !i.district) throw new ApiError(400, 'Fill in every required field.');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Enter a valid email address.');
  if (!PASSWORD_RULES.every(r => r.test(i.password))) throw new ApiError(400, 'Password does not meet the rules.');
  if (db.users.some(u => u.email === email)) throw new ApiError(409, 'An account with this email already exists.');
  // server-side role check: admin can never be chosen
  const role: User['role'] = i.role === 'operator' ? 'operator' : 'user';
  if (role === 'operator' && !i.farmName.trim()) throw new ApiError(400, 'Farm / group name is required for operators.');
  const u: User = { _id: uid('u'), name: i.name.trim(), email, password: i.password, image: '', role, phone: i.phone.trim(), district: i.district, address: '', farmName: role === 'operator' ? i.farmName.trim() : '', isVerified: role !== 'operator', createdAt: now() };
  db.users.push(u); saveDB(); setToken(makeToken(email));
  return pub(u);
}
export async function login(email: string, password: string) {
  await wait();
  const u = loadDB().users.find(x => x.email === email.trim().toLowerCase());
  if (!u || u.password !== password) throw new ApiError(401, 'Email or password is incorrect.');
  setToken(makeToken(u.email));
  return pub(u);
}
export const logout = () => setToken(null);
export function currentUser(): PublicUser | null { try { return pub(verifyToken()); } catch { return null; } }
export async function updateProfile(i: { name: string; image: string; phone: string; district: string; address: string; farmName: string }) {
  await wait();
  const u = verifyToken();
  if (!i.name.trim()) throw new ApiError(400, 'Name is required.');
  Object.assign(u, { name: i.name.trim(), image: i.image, phone: i.phone.trim(), district: i.district, address: i.address.trim() });
  if (u.role === 'operator' && i.farmName.trim()) u.farmName = i.farmName.trim();
  loadDB().batches.forEach(b => { if (b.operatorEmail === u.email) { b.operatorName = u.name; b.farmName = u.farmName; } });
  saveDB();
  return pub(u);
}

// ---------- public batches (Challenge 1 + 3: search, filter, sort, pagination on the "server") ----------
export interface BatchQuery { search?: string; category?: string; district?: string; sort?: string; page?: number; limit?: number }
export async function listBatches(q: BatchQuery) {
  await wait();
  let list = loadDB().batches.filter(b => b.status === 'open');
  if (q.search?.trim()) { const re = new RegExp(q.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); list = list.filter(b => re.test(b.title) || re.test(b.cropName)); }
  if (q.category) list = list.filter(b => b.category === q.category);
  if (q.district) list = list.filter(b => b.district === q.district);
  const sorts: Record<string, (a: Batch, b: Batch) => number> = {
    'price-asc': (a, b) => a.pricePerKg - b.pricePerKg, 'price-desc': (a, b) => b.pricePerKg - a.pricePerKg,
    harvest: (a, b) => a.harvestDate.localeCompare(b.harvestDate), newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  list = [...list].sort(sorts[q.sort || 'newest'] || sorts.newest);
  const limit = q.limit!, total = list.length, totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(1, q.page || 1), totalPages);
  return { batches: list.slice((page - 1) * limit, page * limit), total, page, totalPages };
}
export async function latestOpenBatches() {
  await wait(180);
  return loadDB().batches.filter(b => b.status === 'open' && b.availableKg > 0).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
}
export async function getBatch(id: string) {
  await wait();
  const b = loadDB().batches.find(x => x._id === id);
  if (!b) throw new ApiError(404, 'Batch not found.');
  return b;
}
export async function publicCrops() { await wait(150); return loadDB().crops.filter(c => c.isActive); }
export function batchDistricts() { return [...new Set(loadDB().batches.filter(b => b.status === 'open').map(b => b.district))].sort(); }
export function platformCounts() {
  const db = loadDB();
  return { farms: db.users.filter(u => u.role === 'operator' && u.isVerified).length, open: db.batches.filter(b => b.status === 'open').length,
    kgDelivered: db.orders.filter(o => o.status === 'delivered').reduce((a, o) => a + o.quantityKg, 0), districts: new Set(db.batches.map(b => b.district)).size };
}
export const soldKg = (b: Batch) => b.totalKg - b.availableKg;
export function orderBlocker(b: Batch): string | null {
  if (b.status !== 'open') return `This batch is ${b.status}. Orders are closed.`;
  if (b.harvestDate < today()) return 'The harvest date has passed. Orders are closed.';
  if (b.availableKg <= 0) return 'Sold out. Every kg of this batch is booked.';
  if (b.availableKg < b.minOrderKg) return 'Not enough kg left for the minimum order.';
  return null;
}

// ---------- orders + SSLCommerz (sandbox simulation) ----------
export async function createOrder(batchId: string, f: { phone: string; address: string; district: string; quantityKg: number }) {
  await wait();
  const u = verifyRole('user');
  const db = loadDB();
  const b = db.batches.find(x => x._id === batchId);
  if (!b) throw new ApiError(404, 'Batch not found.');
  const blocked = orderBlocker(b); if (blocked) throw new ApiError(400, blocked);
  if (!f.phone.trim() || !f.address.trim() || !f.district) throw new ApiError(400, 'Phone, district and address are required.');
  const kg = Number(f.quantityKg);
  if (!Number.isInteger(kg)) throw new ApiError(400, 'Quantity must be a whole number of kg.');
  if (kg < b.minOrderKg) throw new ApiError(400, `Minimum order is ${b.minOrderKg} kg.`);
  if (kg > b.availableKg) throw new ApiError(400, `Only ${b.availableKg} kg is left in this batch.`);
  // the server calculates the total; the client amount is never trusted
  const o: Order = { _id: uid('o'), batchId: b._id, batchTitle: b.title, cropName: b.cropName, category: b.category, image: b.image, harvestDate: b.harvestDate,
    operatorEmail: b.operatorEmail, farmName: b.farmName, buyerName: u.name, buyerEmail: u.email, buyerPhone: f.phone.trim(), deliveryAddress: f.address.trim(), deliveryDistrict: f.district,
    quantityKg: kg, pricePerKg: b.pricePerKg, deliveryCharge: b.deliveryCharge, totalAmount: kg * b.pricePerKg + b.deliveryCharge, status: 'pending', paymentStatus: 'unpaid', tranId: tran(), createdAt: now() };
  db.orders.push(o); saveDB();
  return o;
}
export async function gatewaySession(tranId: string) {
  await wait(150);
  const o = loadDB().orders.find(x => x.tranId === tranId);
  if (!o) throw new ApiError(404, 'Payment session not found.');
  return o;
}
function savePayment(o: Order, status: TxStatus, cardType: string, valId = '') {
  const p: Payment = { _id: uid('p'), orderId: o._id, batchId: o.batchId, tranId: o.tranId, valId, amount: o.totalAmount, currency: 'BDT', status, cardType,
    buyerEmail: o.buyerEmail, operatorEmail: o.operatorEmail, cropName: o.cropName, category: o.category, createdAt: now() };
  loadDB().payments.push(p);
}
/** success / fail / cancel callback. Success validates, then reduces kg with one conditional update (Challenge 4). */
export async function gatewayResult(tranId: string, result: 'success' | 'fail' | 'cancel', cardType: string) {
  await wait(900);
  const db = loadDB();
  const o = db.orders.find(x => x.tranId === tranId);
  if (!o) throw new ApiError(404, 'Payment session not found.');
  if (o.status !== 'pending') return { route: o.status === 'failed' ? `payment-fail-${tranId}` : `payment-success-${tranId}` };
  if (result !== 'success') { o.status = 'failed'; savePayment(o, result === 'fail' ? 'FAILED' : 'CANCELLED', cardType); saveDB(); return { route: `payment-${result}-${tranId}` }; }
  const valId = 'VAL' + Date.now().toString(36).toUpperCase();
  // like findOneAndUpdate({ _id, status: 'open', availableKg: { $gte: kg } }, { $inc: { availableKg: -kg } })
  const b = db.batches.find(x => x._id === o.batchId && x.status === 'open' && x.availableKg >= o.quantityKg);
  savePayment(o, 'VALID', cardType, valId);
  if (b) { b.availableKg -= o.quantityKg; o.status = 'confirmed'; o.paymentStatus = 'paid'; }
  else { o.status = 'cancelled'; o.paymentStatus = 'refund_pending'; o.note = 'The last kg was booked by another buyer while you paid. Your refund is pending.'; }
  saveDB();
  return { route: `payment-success-${tranId}` };
}
export async function orderByTran(tranId: string) {
  await wait();
  const u = verifyRole('user');
  const o = loadDB().orders.find(x => x.tranId === tranId);
  if (!o || o.buyerEmail !== u.email) throw new ApiError(404, 'Order not found.');
  return o;
}
export async function myOrders() { await wait(); const u = verifyRole('user'); return loadDB().orders.filter(o => o.buyerEmail === u.email && o.status !== 'pending').sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
export async function myPayments() { await wait(); const u = verifyRole('user'); return loadDB().payments.filter(p => p.buyerEmail === u.email).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }

// ---------- operator ----------
export async function operatorStats() {
  await wait();
  const u = verifyRole('operator');
  const db = loadDB();
  const mine = db.batches.filter(b => b.operatorEmail === u.email);
  // same idea as $match { operatorEmail } + $group { $sum }
  const valid = db.payments.filter(p => p.operatorEmail === u.email && p.status === 'VALID');
  const refunded = db.orders.filter(o => o.operatorEmail === u.email && o.paymentStatus === 'refund_pending').reduce((a, o) => a + o.totalAmount, 0);
  return { totalBatches: mine.length, openBatches: mine.filter(b => b.status === 'open').length,
    kgSold: db.orders.filter(o => o.operatorEmail === u.email && ['confirmed', 'dispatched', 'delivered'].includes(o.status)).reduce((a, o) => a + o.quantityKg, 0),
    revenue: valid.reduce((a, p) => a + p.amount, 0) - refunded, isVerified: u.isVerified };
}
/** Raw rows for the operator charts: every non-pending order on this operator's batches. */
export async function operatorOrders() { await wait(); const u = verifyRole('operator'); return loadDB().orders.filter(o => o.operatorEmail === u.email && o.status !== 'pending'); }
export interface BatchInput { cropId: string; title: string; description: string; image: string; district: string; harvestDate: string; totalKg: number; pricePerKg: number; minOrderKg: number; deliveryCharge: number }
function validateBatch(i: BatchInput, isNew: boolean) {
  if (!i.title.trim() || !i.description.trim() || !i.district || !i.harvestDate) throw new ApiError(400, 'Fill in every field.');
  if (isNew && i.harvestDate <= today()) throw new ApiError(400, 'Harvest date must be in the future.');
  for (const [k, v] of [['Total kg', i.totalKg], ['Price per kg', i.pricePerKg], ['Minimum order', i.minOrderKg]] as const)
    if (!(Number(v) > 0)) throw new ApiError(400, `${k} must be a positive number.`);
  if (!(Number(i.deliveryCharge) >= 0)) throw new ApiError(400, 'Delivery charge cannot be negative.');
  if (Number(i.minOrderKg) > Number(i.totalKg)) throw new ApiError(400, 'Minimum order cannot be more than total kg.');
}
export async function createBatch(i: BatchInput) {
  await wait();
  const u = verifyVerifiedOperator();
  validateBatch(i, true);
  const crop = loadDB().crops.find(c => c._id === i.cropId && c.isActive);
  if (!crop) throw new ApiError(400, 'Choose an active crop.');
  const b: Batch = { _id: uid('b'), cropId: crop._id, cropName: crop.name, category: crop.category, title: i.title.trim(), description: i.description.trim(), image: i.image,
    district: i.district, harvestDate: i.harvestDate, totalKg: +i.totalKg, availableKg: +i.totalKg, pricePerKg: +i.pricePerKg, minOrderKg: +i.minOrderKg, deliveryCharge: +i.deliveryCharge,
    status: 'open', operatorName: u.name, operatorEmail: u.email, farmName: u.farmName, createdAt: now() };
  loadDB().batches.push(b); saveDB();
  return b;
}
export async function myBatches() { await wait(); const u = verifyRole('operator'); return loadDB().batches.filter(b => b.operatorEmail === u.email).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
function ownBatch(id: string) {
  const u = verifyRole('operator');
  const b = loadDB().batches.find(x => x._id === id);
  if (!b) throw new ApiError(404, 'Batch not found.');
  if (b.operatorEmail !== u.email) throw new ApiError(403, 'Forbidden: this is not your batch.');
  return b;
}
export async function updateBatch(id: string, i: BatchInput) {
  await wait(); verifyVerifiedOperator();
  const b = ownBatch(id);
  if (b.status !== 'open') throw new ApiError(400, 'Only an open batch can be edited.');
  validateBatch(i, false);
  const sold = soldKg(b);
  if (+i.totalKg < sold) throw new ApiError(400, `Total kg cannot be lower than the ${sold} kg already sold.`);
  const crop = loadDB().crops.find(c => c._id === i.cropId);
  Object.assign(b, { title: i.title.trim(), description: i.description.trim(), image: i.image, district: i.district, harvestDate: i.harvestDate, totalKg: +i.totalKg,
    availableKg: +i.totalKg - sold, pricePerKg: +i.pricePerKg, minOrderKg: +i.minOrderKg, deliveryCharge: +i.deliveryCharge,
    ...(crop ? { cropId: crop._id, cropName: crop.name, category: crop.category } : {}) });
  saveDB();
  return b;
}
export async function deleteBatch(id: string) {
  await wait(); verifyVerifiedOperator(); ownBatch(id);
  const db = loadDB();
  if (db.orders.some(o => o.batchId === id && ['confirmed', 'dispatched', 'delivered'].includes(o.status)))
    throw new ApiError(400, 'This batch has confirmed orders and cannot be deleted. Cancel it instead.');
  db.batches = db.batches.filter(b => b._id !== id); saveDB();
}
export const BATCH_NEXT: Partial<Record<BatchStatus, BatchStatus[]>> = { open: ['dispatched', 'cancelled'], dispatched: ['delivered'] };
export async function setBatchStatus(id: string, next: BatchStatus) {
  await wait();
  const b = ownBatch(id);
  if (!BATCH_NEXT[b.status]?.includes(next)) throw new ApiError(400, `A ${b.status} batch cannot move to ${next}.`);
  const orders = loadDB().orders.filter(o => o.batchId === id);
  if (next === 'dispatched') orders.forEach(o => { if (o.status === 'confirmed') o.status = 'dispatched'; });
  if (next === 'delivered') orders.forEach(o => { if (o.status === 'dispatched') o.status = 'delivered'; });
  if (next === 'cancelled') orders.forEach(o => { if (o.status === 'confirmed') { o.status = 'cancelled'; o.paymentStatus = 'refund_pending'; o.note = 'Batch cancelled by the farmer. Your refund is pending.'; } });
  b.status = next; saveDB();
  return b;
}
export async function batchOrders(id: string) {
  await wait();
  const b = ownBatch(id);
  return { batch: b, orders: loadDB().orders.filter(o => o.batchId === id && o.status !== 'pending').sort((a, c) => c.createdAt.localeCompare(a.createdAt)) };
}

// ---------- admin ----------
export async function adminStats() {
  await wait();
  verifyRole('admin');
  const db = loadDB();
  const valid = db.payments.filter(p => p.status === 'VALID');
  // $group by category, $sum amount
  const byCat = new Map<CropCategory, number>();
  valid.forEach(p => byCat.set(p.category, (byCat.get(p.category) || 0) + p.amount));
  return { users: db.users.length, operators: db.users.filter(u => u.role === 'operator').length, pendingOperators: db.users.filter(u => u.role === 'operator' && !u.isVerified).length,
    batches: db.batches.length, revenue: valid.reduce((a, p) => a + p.amount, 0),
    revenueByCategory: [...byCat.entries()].map(([category, revenue]) => ({ category, revenue })).sort((a, b) => b.revenue - a.revenue),
    topFarms: Object.entries(valid.reduce<Record<string, number>>((a, p) => { a[p.operatorEmail] = (a[p.operatorEmail] || 0) + p.amount; return a; }, {}))
      .map(([email, revenue]) => ({ farm: db.users.find(u => u.email === email)?.farmName || email, revenue })).sort((a, b) => b.revenue - a.revenue).slice(0, 4),
    validPayments: valid.map(p => ({ amount: p.amount, createdAt: p.createdAt })),
    orderStatus: (['confirmed', 'dispatched', 'delivered', 'cancelled', 'failed'] as const).map(s => ({ status: s, count: db.orders.filter(o => o.status === s).length })),
    batchStatus: (['open', 'dispatched', 'delivered', 'cancelled'] as const).map(s => ({ status: s, count: db.batches.filter(b => b.status === s).length })) };
}
export async function adminCrops() { await wait(); verifyRole('admin'); return [...loadDB().crops].sort((a, b) => a.name.localeCompare(b.name)); }
export interface CropInput { name: string; category: CropCategory; image: string; season: string; description: string }
function validateCrop(i: CropInput, id?: string) {
  if (!i.name.trim() || !i.season.trim() || !i.description.trim()) throw new ApiError(400, 'Fill in every field.');
  if (loadDB().crops.some(c => c._id !== id && c.name.toLowerCase() === i.name.trim().toLowerCase())) throw new ApiError(409, 'A crop with this name already exists.');
}
export async function createCrop(i: CropInput) { await wait(); verifyRole('admin'); validateCrop(i); const c: Crop = { _id: uid('c'), ...i, name: i.name.trim(), isActive: true, createdAt: now() }; loadDB().crops.push(c); saveDB(); return c; }
export async function updateCrop(id: string, i: CropInput) {
  await wait(); verifyRole('admin'); validateCrop(i, id);
  const c = loadDB().crops.find(x => x._id === id);
  if (!c) throw new ApiError(404, 'Crop not found.');
  Object.assign(c, i, { name: i.name.trim() }); saveDB(); return c;
}
export async function toggleCrop(id: string) { await wait(200); verifyRole('admin'); const c = loadDB().crops.find(x => x._id === id)!; c.isActive = !c.isActive; saveDB(); return c; }
export async function deleteCrop(id: string) {
  await wait(); verifyRole('admin');
  const db = loadDB();
  if (db.batches.some(b => b.cropId === id)) throw new ApiError(400, 'This crop is used by batches. Make it inactive instead.');
  db.crops = db.crops.filter(c => c._id !== id); saveDB();
}
export async function adminUsers() { await wait(); verifyRole('admin'); return loadDB().users.map(pub).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
export async function setVerified(userId: string, v: boolean) {
  await wait(); verifyRole('admin');
  const u = loadDB().users.find(x => x._id === userId);
  if (!u || u.role !== 'operator') throw new ApiError(400, 'Only operators can be verified.');
  u.isVerified = v; saveDB(); return pub(u);
}
export async function adminBatches() { await wait(); verifyRole('admin'); return [...loadDB().batches].sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
export async function adminPayments() { await wait(); verifyRole('admin'); return [...loadDB().payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }

// ---------- data sent to the AI with the prompt ----------
export function aiBatchContext() {
  return loadDB().batches.filter(b => b.status === 'open' && b.availableKg > 0 && b.harvestDate >= today())
    .map(b => ({ id: b._id, title: b.title, crop: b.cropName, category: b.category, district: b.district, harvestDate: b.harvestDate, pricePerKg: b.pricePerKg,
      availableKg: b.availableKg, minOrderKg: b.minOrderKg, deliveryCharge: b.deliveryCharge, farm: b.farmName }));
}
export function cropsForAI() { return loadDB().crops.filter(c => c.isActive).map(c => ({ name: c.name, category: c.category, season: c.season })); }
