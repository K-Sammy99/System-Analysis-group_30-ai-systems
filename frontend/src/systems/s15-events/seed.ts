import type { AuditEntry } from '../../core/demoStore';
import type { EventRec, Gate, Session } from './ai';

// Fictional events, venues and artists.

export interface Order { id: string; event: string; buyer: string; qty: number; total: number; session: Session; p: number; status: 'Confirmed' | 'Held' | 'Cancelled & refunded'; codes: string[]; at: string }
export interface Scan { code: string; gate: string; result: 'Valid' | 'Already used' | 'Held order' | 'Unknown'; at: string }
export interface EventsState { events: EventRec[]; interests: string[]; history: string[]; orders: Order[]; gates: Gate[]; totalStewards: number; scans: Scan[]; audit: AuditEntry[] }

const day = (n: number) => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
export const code = (prefix: string, n: number) => `${prefix}-${(1000 + n).toString()}`;

export const seedEvents = (): EventsState => {
  const events: EventRec[] = [
    { id: 'E1', title: 'Harmattan Beats Festival', date: day(14), venue: 'Coastal Park, Accra', capacity: 12000, sold: 5400, daysLeft: 14, followersK: 820, price: 200, weekend: true, tags: ['afrobeats', 'festival', 'outdoor', 'nightlife'] },
    { id: 'E2', title: 'Accra Tech Summit', date: day(21), venue: 'Ridge Conference Centre', capacity: 1500, sold: 780, daysLeft: 21, followersK: 60, price: 350, weekend: false, tags: ['tech', 'conference', 'indoor', 'networking'] },
    { id: 'E3', title: 'Highlife Legends Night', date: day(9), venue: 'Osu Arts Hall', capacity: 3000, sold: 900, daysLeft: 9, followersK: 300, price: 120, weekend: true, tags: ['highlife', 'concert', 'indoor', 'nightlife'] },
    { id: 'E4', title: 'Chale Comedy Live', date: day(5), venue: 'National Theatre (fictional booking)', capacity: 2000, sold: 1220, daysLeft: 5, followersK: 450, price: 150, weekend: true, tags: ['comedy', 'indoor', 'nightlife'] },
    { id: 'E5', title: 'Kente & Craft Market', date: day(30), venue: 'Adenta Green', capacity: 5000, sold: 1000, daysLeft: 30, followersK: 40, price: 50, weekend: true, tags: ['culture', 'market', 'outdoor', 'family'] },
    { id: 'E6', title: 'Gospel Praise Fest', date: day(18), venue: 'Coastal Park, Accra', capacity: 8000, sold: 2800, daysLeft: 18, followersK: 500, price: 80, weekend: true, tags: ['gospel', 'concert', 'outdoor', 'family'] },
  ];
  const human: Session = { seconds_to_checkout: 140, tickets_in_order: 2, accounts_on_device: 1, orders_from_ip_last_hour: 0, pointer_events: 60 };
  const orders: Order[] = [1, 2, 3].map((n) => ({ id: `OR-${n}`, event: 'E1', buyer: ['Ama K.', 'Kofi B.', 'Esi T.'][n - 1], qty: n === 3 ? 1 : 2, total: (n === 3 ? 1 : 2) * 200, session: human, p: 0.01, status: 'Confirmed', codes: Array.from({ length: n === 3 ? 1 : 2 }, (_, i) => code('HBF', n * 2 + i)), at: new Date(Date.now() - n * 3600e3).toISOString() }));
  return {
    events, interests: ['afrobeats', 'outdoor'], history: ['E3'], orders,
    gates: [{ id: 'A', name: 'Main gate', share: 0.55, stewards: 6 }, { id: 'B', name: 'North gate', share: 0.2, stewards: 2 }, { id: 'C', name: 'South gate', share: 0.18, stewards: 2 }, { id: 'D', name: 'VIP & accessible gate', share: 0.07, stewards: 2 }],
    totalStewards: 12,
    scans: [{ code: code('HBF', 3), gate: 'Main gate', result: 'Valid', at: new Date(Date.now() - 20 * 60e3).toISOString() }],
    audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional events and orders)' }],
  };
};
