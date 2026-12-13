// Browser "database" for the demo: the 5 collections from the requirement doc (users, crops, batches, orders, payments).
// Everything is kept in localStorage, so changes survive a reload. "Reset demo data" brings back this seed.
import type { Batch, Crop, DB, Order, Payment, User } from './types';

const KEY = 'krishihaat_demo_db_v2';
let memory: DB | null = null;
const DAY = 864e5;
const iso = (d: number) => new Date(Date.now() + d * DAY).toISOString();
const dateOnly = (d: number) => iso(d).slice(0, 10);
export const uid = (p = '') => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const tran = () => 'KH' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

function seed(): DB {
  const u = (id: string, name: string, email: string, password: string, role: User['role'], district: string, extra: Partial<User> = {}, ago = 120): User =>
    ({ _id: id, name, email, password, image: '', role, phone: '01' + (7e8 + Math.floor(Math.random() * 99999999)).toString().slice(0, 9), district, address: '', farmName: '', isVerified: role !== 'operator', createdAt: iso(-ago), ...extra });
  const users: User[] = [
    u('uadmin', 'Arif Hossain', 'admin@krishihaat.com', 'Admin@123', 'admin', 'Dhaka', {}, 200),
    u('ukarim', 'Abdul Karim', 'karim@krishihaat.com', 'Operator@123', 'operator', 'Rajshahi', { farmName: 'Barind Mango Growers', address: 'Godagari, Rajshahi', isVerified: true }, 190),
    u('ushirin', 'Shirin Akter', 'shirin@krishihaat.com', 'Operator@123', 'operator', 'Dinajpur', { farmName: 'Dinajpur Krishi Collective', address: 'Birol, Dinajpur', isVerified: true }, 180),
    u('ujamal', 'Jamal Uddin', 'jamal@krishihaat.com', 'Operator@123', 'operator', 'Satkhira', { farmName: 'Sundarban Mou & Matsya Samity', address: 'Shyamnagar, Satkhira', isVerified: true }, 170),
    u('umotin', 'Motin Mia', 'motin@krishihaat.com', 'Operator@123', 'operator', 'Sirajganj', { farmName: 'Chalan Beel Fish Farmers', address: 'Tarash, Sirajganj', isVerified: false }, 4),
    u('unadia', 'Nadia Islam', 'user@krishihaat.com', 'User@123', 'user', 'Dhaka', { address: 'House 14, Road 9, Dhanmondi, Dhaka' }, 150),
    u('urafiq', 'Rafiq Hasan', 'rafiq@krishihaat.com', 'User@123', 'user', 'Chattogram', { address: 'GEC Circle, Chattogram' }, 140),
    u('utania', 'Tania Ahmed', 'tania@krishihaat.com', 'User@123', 'user', 'Dhaka', { address: 'Sector 7, Uttara, Dhaka' }, 90),
  ];
  const c = (id: string, name: string, category: Crop['category'], season: string, description: string, isActive = true): Crop =>
    ({ _id: id, name, category, image: '', season, description, isActive, createdAt: iso(-200) });
  const crops: Crop[] = [
    c('c01', 'Himsagar Mango', 'Fruit', 'May to July', 'Fibreless, sweet mango from Rajshahi and Chapainawabganj.'),
    c('c02', 'Langra Mango', 'Fruit', 'June to July', 'Juicy green-skinned mango with a strong aroma.'),
    c('c03', 'Bombai Lychee', 'Fruit', 'May to June', 'Red, sweet lychee from Dinajpur orchards.'),
    c('c04', 'Chinigura Rice', 'Rice & Grain', 'November to January', 'Small-grain aromatic rice for polao and payesh.'),
    c('c05', 'Katarivog Rice', 'Rice & Grain', 'November to December', 'Famous fine aromatic rice of Dinajpur.'),
    c('c06', 'Padma Hilsa', 'Fish', 'June to October', 'River hilsa from the Padma and Meghna.'),
    c('c07', 'Sundarbans Khalisha Honey', 'Honey & Dairy', 'March to May', 'Raw honey collected by mouals in the Sundarbans.'),
    c('c08', 'Khejur Gur', 'Honey & Dairy', 'December to February', 'Date palm jaggery made from fresh winter sap.'),
    c('c09', 'Bogura Red Chili', 'Spice', 'December to March', 'Sun-dried red chili from the char lands of Bogura.'),
    c('c10', 'Winter Vegetable Box', 'Vegetable', 'November to February', 'Cauliflower, cabbage, tomato and beans in one box.'),
    c('c11', 'Diamond Potato', 'Vegetable', 'January to March', 'Smooth-skinned potato from Munshiganj.'),
    c('c12', 'Haribhanga Mango', 'Fruit', 'June to July', 'Round, fibreless mango from Rangpur.', false),
  ];
  const op = (e: string) => { const x = users.find(v => v.email === e)!; return { operatorName: x.name, operatorEmail: x.email, farmName: x.farmName }; };
  const b = (id: string, cropId: string, title: string, description: string, district: string, harvestIn: number, totalKg: number, pricePerKg: number, minOrderKg: number, deliveryCharge: number, status: Batch['status'], opEmail: string, ago: number): Batch => {
    const cr = crops.find(x => x._id === cropId)!;
    return { _id: id, cropId, cropName: cr.name, category: cr.category, title, description, image: '', district, harvestDate: dateOnly(harvestIn), totalKg, availableKg: totalKg, pricePerKg, minOrderKg, deliveryCharge, status, createdAt: iso(-ago), ...op(opEmail) };
  };
  const K = 'karim@krishihaat.com', S = 'shirin@krishihaat.com', J = 'jamal@krishihaat.com';
  const batches: Batch[] = [
    b('b01', 'c04', 'Naogaon Chinigura, new season', 'Freshly milled Chinigura from our own fields in Naogaon. Sun-dried, no polish, packed in 5 kg cloth bags.', 'Naogaon', 10, 300, 145, 5, 120, 'open', K, 12),
    b('b02', 'c05', 'Dinajpur Katarivog, first harvest', 'Aromatic Katarivog grown by 18 farmer families in Birol. Husked at our village mill a week before delivery.', 'Dinajpur', 16, 800, 95, 10, 120, 'open', S, 11),
    b('b03', 'c10', 'Winter vegetable box from Birol', 'A 5 kg mixed box of cauliflower, cabbage, tomato and beans, picked the morning it ships.', 'Dinajpur', 6, 400, 45, 5, 100, 'open', S, 10),
    b('b04', 'c08', 'Jashore Khejur Gur (nolen patali)', 'Patali gur made by our gachhis from the first winter sap. No sugar added, packed in clay pots.', 'Jashore', 9, 500, 380, 2, 120, 'open', J, 9),
    b('b05', 'c07', 'Sundarbans Khalisha Honey 2027', 'Raw honey from the Khalisha flower season, filtered by cloth only. Pre-order now, delivered after the April collection.', 'Satkhira', 130, 300, 950, 1, 120, 'open', J, 8),
    b('b06', 'c09', 'Bogura char red chili', 'Sun-dried whole red chili from the char lands of the Jamuna. Bright colour, medium heat.', 'Bogura', 28, 250, 320, 2, 120, 'open', S, 7),
    b('b07', 'c01', 'Rajshahi Himsagar 2027, early booking', 'Book early for next season. Formalin-free Himsagar from 40 trees in Godagari, ripened naturally and packed in 20 kg crates.', 'Rajshahi', 175, 600, 130, 10, 150, 'open', K, 6),
    b('b08', 'c02', 'Chapainawabganj Langra 2027', 'Langra from our partner orchards in Shibganj. Harvested at the right time, never ripened with carbide.', 'Chapainawabganj', 190, 500, 120, 10, 150, 'open', K, 5),
    b('b09', 'c06', 'Chandpur Hilsa, winter catch', 'Hilsa between 800 g and 1 kg, caught by our fishers and flash-frozen the same day.', 'Chandpur', 20, 200, 1400, 2, 150, 'open', J, 4),
    b('b10', 'c11', 'Munshiganj Diamond Potato', 'Cold-storage free, field-fresh Diamond potato in 10 kg sacks.', 'Munshiganj', 45, 1000, 32, 10, 100, 'open', K, 3),
    b('b11', 'c04', 'Chinigura for Eid, small batch', 'A small batch of extra-aged Chinigura for festive polao.', 'Naogaon', 25, 150, 160, 5, 120, 'open', K, 2),
    b('b12', 'c05', 'Katarivog, November batch', 'Our first Katarivog batch of the season.', 'Dinajpur', -3, 300, 92, 10, 120, 'dispatched', S, 30),
    b('b13', 'c03', 'Dinajpur Bombai Lychee 2026', 'Bombai lychee from our orchard, picked and packed the same day.', 'Dinajpur', -175, 400, 280, 5, 150, 'delivered', S, 200),
    b('b14', 'c01', 'Rajshahi Himsagar 2026', 'Last season’s Himsagar from Godagari.', 'Rajshahi', -160, 700, 120, 10, 150, 'delivered', K, 190),
    b('b15', 'c06', 'Padma Hilsa, monsoon catch', 'Monsoon hilsa from the Padma near Rajbari.', 'Rajbari', -45, 250, 1300, 2, 150, 'delivered', J, 80),
    b('b16', 'c02', 'Langra 2026, late batch', 'Late Langra batch from Shibganj.', 'Chapainawabganj', -120, 300, 110, 10, 150, 'cancelled', K, 140),
  ];
  const buyers = { nadia: users[5], rafiq: users[6], tania: users[7] };
  const orders: Order[] = []; const payments: Payment[] = [];
  const methods = ['bKash', 'Nagad', 'VISA', 'Rocket', 'MASTERCARD'];
  let n = 0;
  const o = (bid: string, who: User, kg: number, status: Order['status'], ago: number) => {
    const bt = batches.find(x => x._id === bid)!; n++;
    const pay: Order['paymentStatus'] = status === 'failed' ? 'unpaid' : status === 'cancelled' ? 'refund_pending' : 'paid';
    const tranId = 'KHSEED' + String(1000 + n);
    const total = kg * bt.pricePerKg + bt.deliveryCharge;
    const ord: Order = { _id: 'o' + n, batchId: bt._id, batchTitle: bt.title, cropName: bt.cropName, category: bt.category, image: bt.image, harvestDate: bt.harvestDate,
      operatorEmail: bt.operatorEmail, farmName: bt.farmName, buyerName: who.name, buyerEmail: who.email, buyerPhone: who.phone, deliveryAddress: who.address || 'Mirpur 10, Dhaka', deliveryDistrict: who.district,
      quantityKg: kg, pricePerKg: bt.pricePerKg, deliveryCharge: bt.deliveryCharge, totalAmount: total, status, paymentStatus: pay, tranId, createdAt: iso(-ago),
      note: status === 'cancelled' ? 'Batch cancelled by the farmer. Your refund is pending.' : undefined };
    orders.push(ord);
    payments.push({ _id: 'p' + n, orderId: ord._id, batchId: bt._id, tranId, valId: pay === 'unpaid' ? '' : 'VAL' + tranId, amount: total, currency: 'BDT',
      status: status === 'failed' ? 'FAILED' : 'VALID', cardType: methods[n % methods.length], buyerEmail: who.email, operatorEmail: bt.operatorEmail, cropName: bt.cropName, category: bt.category, createdAt: iso(-ago) });
    if (pay !== 'unpaid' && status !== 'cancelled') bt.availableKg -= kg;
  };
  // open batches
  o('b01', buyers.rafiq, 120, 'confirmed', 9); o('b01', buyers.tania, 100, 'confirmed', 8); o('b01', buyers.nadia, 80, 'confirmed', 7); // b01 sold out (300)
  o('b02', buyers.nadia, 30, 'confirmed', 6); o('b02', buyers.tania, 50, 'confirmed', 5); o('b02', buyers.rafiq, 60, 'confirmed', 4);
  o('b03', buyers.nadia, 10, 'failed', 3); o('b03', buyers.tania, 15, 'confirmed', 3);
  o('b04', buyers.rafiq, 6, 'confirmed', 4); o('b04', buyers.nadia, 4, 'confirmed', 2);
  o('b05', buyers.tania, 5, 'confirmed', 3);
  o('b07', buyers.nadia, 20, 'confirmed', 2); o('b07', buyers.rafiq, 40, 'confirmed', 1);
  o('b09', buyers.tania, 4, 'confirmed', 2);
  // past batches
  o('b12', buyers.nadia, 25, 'dispatched', 25); o('b12', buyers.rafiq, 30, 'dispatched', 28); o('b12', buyers.tania, 40, 'dispatched', 24);
  o('b13', buyers.nadia, 10, 'delivered', 190); o('b13', buyers.rafiq, 25, 'delivered', 188);
  o('b14', buyers.rafiq, 40, 'delivered', 185); o('b14', buyers.nadia, 15, 'delivered', 176); o('b14', buyers.tania, 20, 'delivered', 182);
  o('b15', buyers.nadia, 3, 'delivered', 70); o('b15', buyers.tania, 5, 'delivered', 68);
  o('b16', buyers.nadia, 15, 'cancelled', 130);
  return { users, crops, batches, orders, payments };
}

export function loadDB(): DB {
  if (memory) return memory;
  try { const raw = localStorage.getItem(KEY); if (raw) { memory = JSON.parse(raw); return memory!; } } catch { /* storage blocked: keep it in memory */ }
  memory = seed(); saveDB(); return memory;
}
export function saveDB() { if (!memory) return; try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* ignore */ } }
export function resetDB() { memory = seed(); saveDB(); }
