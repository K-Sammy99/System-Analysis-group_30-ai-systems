import type { AuditEntry } from '../../core/demoStore';
import type { PastOrder, Product } from './ai';

// Fictional sample data for Option 1. Names, shops and orders are invented.

export interface CartLine { id: string; qty: number }
export interface Order { id: string; customer: string; items: CartLine[]; total: number; status: 'Placed' | 'Paid' | 'Packed' | 'Out for delivery' | 'Delivered'; method: string; date: string; eta: string }
export interface Review { id: string; product: string; customer: string; rating: number; text: string; moderation: 'visible' | 'removed' | 'kept' }
export interface Account { id: string; name: string; email: string; role: 'Customer' | 'Seller' | 'Administrator'; status: 'active' | 'pending' | 'suspended'; shop?: string }
export interface MarketState {
  products: Product[]; history: PastOrder[]; orders: Order[]; reviews: Review[]; accounts: Account[];
  cart: CartLine[]; viewed: string[]; chat: { from: 'me' | 'bot'; text: string; products?: string[] }[];
  nextOrder: number; audit: AuditEntry[];
}

export const ME = 'Ama Mensah';
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const P = (id: string, name: string, category: string, price: number, stock: number, seller: string, colour: string, tags: string[], monthly: number[], status: Product['status'] = 'approved'): Product =>
  ({ id, name, category, price, stock, seller, colour, tags, monthly, status });

export const seedProducts = (): Product[] => [
  P('P01', 'Black School Sneakers', 'Shoes', 120, 4, 'Kente Kicks', 'black', ['school', 'shoes', 'sneakers', 'canvas', 'gift'], [38, 42, 47, 55, 61, 66]),
  P('P02', 'White Running Trainers', 'Shoes', 185, 22, 'Kente Kicks', 'white', ['running', 'sport', 'shoes', 'gift'], [20, 22, 21, 25, 24, 27]),
  P('P03', 'Brown Leather Sandals', 'Shoes', 95, 30, 'Kente Kicks', 'brown', ['sandals', 'leather', 'shoes'], [30, 26, 24, 22, 19, 18]),
  P('P04', 'Ankle Socks (3 pairs)', 'Fashion', 25, 80, 'Kente Kicks', 'white', ['socks', 'school', 'fashion'], [44, 47, 52, 58, 60, 64]),
  P('P05', 'Galaxy A15 Smartphone', 'Phones', 1650, 9, 'Volta Mobile', 'black', ['phone', 'android', 'smartphone'], [9, 11, 10, 12, 13, 14]),
  P('P06', 'Shockproof Phone Case', 'Phones', 45, 60, 'Volta Mobile', 'blue', ['case', 'phone', 'accessory', 'gift'], [25, 28, 30, 33, 35, 39]),
  P('P07', 'Fast Charger 25W', 'Phones', 90, 35, 'Volta Mobile', 'white', ['charger', 'phone', 'accessory'], [18, 20, 23, 22, 26, 28]),
  P('P08', 'Wireless Earbuds', 'Phones', 175, 15, 'Volta Mobile', 'black', ['earbuds', 'audio', 'music', 'gift'], [12, 15, 17, 21, 24, 29]),
  P('P09', 'Kente Print Tote Bag', 'Fashion', 80, 25, 'Adinkra Threads', 'multi', ['bag', 'kente', 'fashion', 'gift'], [14, 16, 18, 17, 20, 22]),
  P('P10', 'Leather School Bag', 'Fashion', 150, 12, 'Adinkra Threads', 'brown', ['bag', 'school', 'leather'], [16, 18, 22, 27, 30, 33]),
  P('P11', 'Things Fall Apart (paperback)', 'Books', 60, 40, 'Osu Book Hub', 'multi', ['novel', 'books', 'literature', 'gift'], [10, 12, 11, 13, 12, 14]),
  P('P12', 'Systems Analysis & Design Workbook', 'Books', 110, 18, 'Osu Book Hub', 'multi', ['textbook', 'books', 'school', 'computer'], [8, 9, 15, 18, 22, 25]),
  P('P13', 'Gold Adinkra Pendant', 'Fashion', 240, 6, 'Golden Stool Crafts', 'gold', ['jewellery', 'gift', 'adinkra'], [0, 0, 0, 0, 0, 0], 'pending'),
];

// Customers' baskets, built from shopping patterns (school kit, phone kit, gifts, readers) with a fixed
// pseudo-random generator, so the same 60 orders appear on every visit.
const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const NAMES = ['Kwame Asante', 'Efua Boateng', 'Kojo Owusu', 'Abena Darko', 'Yaw Mensah', 'Akosua Frimpong', 'Kofi Appiah', 'Adjoa Nyarko', 'Kwesi Ofori',
  'Esi Quaye', 'Nana Agyeman', 'Afia Sarpong', 'Yaa Antwi', 'Fiifi Acquah', 'Ekow Arthur', 'Akua Bonsu', 'Selorm Dzokoto', 'Delali Kpodo', 'Mawuli Ahiable',
  'Elikem Amegashie', 'Naa Okailey Tetteh', 'Nii Armah', 'Dede Lamptey', 'Ato Hagan', 'Araba Koomson', 'Baaba Eshun', 'Kwabena Adu', 'Ewurabena Ansah', 'Paa Kwesi Mends', 'Adwoa Pokuaa'];
const PATTERNS = [['P01', 'P04', 'P10', 'P12'], ['P05', 'P06', 'P07', 'P08'], ['P09', 'P11', 'P08', 'P06'], ['P02', 'P04', 'P08'], ['P11', 'P12', 'P10'], ['P03', 'P09', 'P04']];

export const seedHistory = (): PastOrder[] => {
  const r = rand(30);
  const orders: PastOrder[] = [];
  for (let i = 0; i < 60; i++) {
    const customer = NAMES[i % NAMES.length];
    const pat = PATTERNS[Math.floor(r() * PATTERNS.length)];
    const items = pat.filter(() => r() < 0.62);
    if (r() < 0.2) items.push(`P${String(1 + Math.floor(r() * 12)).padStart(2, '0')}`);
    if (!items.length) items.push(pat[0]);
    orders.push({ customer, items: [...new Set(items)] });
  }
  orders.push({ customer: ME, items: ['P01', 'P04'] }, { customer: ME, items: ['P11'] });
  return orders;
};

export const seedMarket = (): MarketState => ({
  products: seedProducts(),
  history: seedHistory(),
  orders: [
    { id: '1042', customer: ME, items: [{ id: 'P01', qty: 1 }, { id: 'P04', qty: 2 }], total: 170, status: 'Out for delivery', method: 'Mobile Money', date: '2026-12-03', eta: 'today before 5 PM' },
    { id: '1031', customer: ME, items: [{ id: 'P11', qty: 1 }], total: 60, status: 'Delivered', method: 'Card', date: '2026-11-21', eta: 'delivered 23 Nov' },
    { id: '1045', customer: 'Kojo Owusu', items: [{ id: 'P05', qty: 1 }, { id: 'P06', qty: 1 }], total: 1695, status: 'Paid', method: 'Card', date: '2026-12-04', eta: 'in 2 working days' },
    { id: '1046', customer: 'Efua Boateng', items: [{ id: 'P02', qty: 1 }, { id: 'P04', qty: 1 }], total: 210, status: 'Paid', method: 'Mobile Money', date: '2026-12-05', eta: 'in 2 working days' },
    { id: '1044', customer: 'Abena Darko', items: [{ id: 'P10', qty: 1 }], total: 150, status: 'Packed', method: 'Mobile Money', date: '2026-12-04', eta: 'tomorrow' },
  ],
  reviews: [
    { id: 'R1', product: 'P01', customer: 'Kwame Asante', rating: 5, text: 'Very comfortable and durable. My son loves them for school!', moderation: 'visible' },
    { id: 'R2', product: 'P01', customer: 'Efua Boateng', rating: 4, text: 'Good quality but delivery was a bit slow.', moderation: 'visible' },
    { id: 'R3', product: 'P05', customer: 'Kojo Owusu', rating: 5, text: 'Excellent phone, fast and the camera is sharp. Highly recommend.', moderation: 'visible' },
    { id: 'R4', product: 'P06', customer: 'Yaw Mensah', rating: 2, text: 'The case cracked after one week. Not durable at all.', moderation: 'visible' },
    { id: 'R5', product: 'P08', customer: 'Akosua Frimpong', rating: 5, text: 'Terrible sound and they broke in two days. Worst purchase.', moderation: 'visible' },
    { id: 'R6', product: 'P07', customer: 'Kofi Appiah', rating: 1, text: 'Fake charger, the seller is a thief. Buy original from me on whatsapp 0244000000', moderation: 'visible' },
    { id: 'R7', product: 'P11', customer: ME, rating: 5, text: 'A beautiful classic, arrived quickly and in perfect condition.', moderation: 'visible' },
    { id: 'R8', product: 'P10', customer: 'Adjoa Nyarko', rating: 3, text: 'It is okay. The strap is a bit tight.', moderation: 'visible' },
    { id: 'R9', product: 'P02', customer: 'Kwesi Ofori', rating: 4, text: 'Nice trainers, not bad for the price.', moderation: 'visible' },
    { id: 'R10', product: 'P12', customer: 'Esi Quaye', rating: 5, text: 'Really helpful for my SAD course, great DFD examples.', moderation: 'visible' },
  ],
  accounts: [
    { id: 'U1', name: 'Nana Ama Serwaa', email: 'admin@marketplace.demo', role: 'Administrator', status: 'active' },
    { id: 'U2', name: 'Kwaku Boadu', email: 'kwaku@kentekicks.demo', role: 'Seller', status: 'active', shop: 'Kente Kicks' },
    { id: 'U3', name: 'Selasi Agbeko', email: 'selasi@voltamobile.demo', role: 'Seller', status: 'active', shop: 'Volta Mobile' },
    { id: 'U4', name: 'Abla Dzifa', email: 'abla@adinkra.demo', role: 'Seller', status: 'active', shop: 'Adinkra Threads' },
    { id: 'U5', name: 'Kobby Tagoe', email: 'kobby@osubooks.demo', role: 'Seller', status: 'active', shop: 'Osu Book Hub' },
    { id: 'U6', name: 'Owura Kwadwo', email: 'owura@goldenstool.demo', role: 'Seller', status: 'pending', shop: 'Golden Stool Crafts' },
    { id: 'U7', name: ME, email: 'ama.mensah@mail.demo', role: 'Customer', status: 'active' },
    { id: 'U8', name: 'Kojo Owusu', email: 'kojo.owusu@mail.demo', role: 'Customer', status: 'active' },
    { id: 'U9', name: 'Efua Boateng', email: 'efua.b@mail.demo', role: 'Customer', status: 'active' },
    { id: 'U10', name: 'Kofi Appiah', email: 'kofi.appiah@mail.demo', role: 'Customer', status: 'active' },
  ],
  cart: [],
  viewed: ['P10'],
  chat: [{ from: 'bot', text: 'Hello! I am Group 30 Assistant. How can I help you today?' }],
  nextOrder: 1047,
  audit: [{ at: '2026-12-05T08:00:00Z', actor: 'System', action: 'Marketplace opened with fictional sample data' }],
});
