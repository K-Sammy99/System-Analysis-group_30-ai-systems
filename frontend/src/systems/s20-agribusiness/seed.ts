import type { AuditEntry } from '../../core/demoStore';
import type { Lot, Market, Order } from './ai';

// Fictional "Techiman Tomato Growers Cooperative"; farmers and buyers invented.

export interface Alloc { id: string; order: string; lot: string; crates: number; price: number; status: 'Approved' | 'Shipped' | 'Delivered & paid'; route?: string; spoiledPct?: number }
export interface AgriState { market: Market; published: Record<'A' | 'B' | 'C', number> | null; lots: Lot[]; orders: Order[]; allocs: Alloc[]; payments: { farmer: string; amount: number; at: string }[]; audit: AuditEntry[] }

const ago = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

export const seedAgri = (): AgriState => ({
  market: { lastWeek: 950, lean: false, imports: true, rainMm: 40, festive: new Date().getMonth() === 11 },
  published: null,
  lots: [
    { id: 'LT-11', farmer: 'Kwame Boateng', crates: 40, grade: 'A', harvested: ago(1), left: 40 },
    { id: 'LT-12', farmer: 'Akua Sarpong', crates: 30, grade: 'B', harvested: ago(1), left: 30 },
    { id: 'LT-13', farmer: 'Yaw Adu', crates: 25, grade: 'C', harvested: ago(2), left: 25 },
  ],
  orders: [
    { id: 'OR-31', buyer: 'Makola Fresh Foods (fictional)', minGrade: 'B', crates: 60, maxPrice: 1100, destination: 'Accra' },
    { id: 'OR-32', buyer: 'SunPaste Processing (fictional)', minGrade: 'C', crates: 25, maxPrice: 800, destination: 'Kumasi' },
  ],
  allocs: [], payments: [],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional cooperative, farmers and buyers)' }],
});
