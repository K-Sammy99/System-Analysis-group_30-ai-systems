import type { AuditEntry } from '../../core/demoStore';
import type { DayPlan, Element, Milestone, Worker } from './ai';

// Fictional project "Harbour View Offices, Spintex" (4 storeys). All names and figures invented.

export interface PpeEvent { id: string; worker: string; at: string; helmet: boolean; vest: boolean; decision?: 'Confirmed' | 'Dismissed'; note?: string }
export interface ConState {
  queue: Worker[]; events: PpeEvent[]; stopWork: boolean; incidents: { at: string; text: string }[];
  plan: DayPlan[]; stock: number; leadDays: number; orders: { qty: number; due: string; status: 'Ordered' }[];
  milestones: Milestone[]; elements: Element[]; resolutions: Record<string, string>; audit: AuditEntry[];
}

const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const SKIN = ['#8d5524', '#6b3e1f', '#a0662f', '#5a3416'];
const SHIRT = ['#2c5aa0', '#5f6b75', '#3b7a57', '#7a3b8a', '#c0392b'];

export const seedCon = (): ConState => ({
  queue: Array.from({ length: 14 }, (_, i) => ({
    id: `W${101 + i}`, skin: SKIN[i % 4], shirt: SHIRT[i % 5],
    helmet: i === 4 || i === 11 ? null : (['yellow', 'white', 'orange', 'yellow'] as const)[i % 4],
    vest: i === 8 ? null : i % 3 === 0 ? 'orange' : 'lime', cap: i === 11,
  })),
  events: [], stopWork: false, incidents: [],
  plan: [
    { date: day(1), area: 180, activity: 'Concreting', workers: 28, rain: false },
    { date: day(2), area: 120, activity: 'Blockwork', workers: 22, rain: false },
    { date: day(3), area: 140, activity: 'Blockwork', workers: 22, rain: true },
    { date: day(4), area: 200, activity: 'Concreting', workers: 30, rain: false },
    { date: day(5), area: 90, activity: 'Finishing', workers: 14, rain: false },
    { date: day(6), area: 130, activity: 'Blockwork', workers: 24, rain: false },
    { date: day(7), area: 60, activity: 'Finishing', workers: 10, rain: false },
  ],
  stock: 90, leadDays: 2, orders: [],
  milestones: [
    { id: 'MS1', name: 'Foundations & ground beams', plannedPct: 100, actualPct: 100, rainDays: 2, lateDeliveries: 0, changeOrders: 0, crewChange: 0, done: true },
    { id: 'MS2', name: 'Ground-floor slab', plannedPct: 95, actualPct: 93, rainDays: 3, lateDeliveries: 0, changeOrders: 1, crewChange: 5 },
    { id: 'MS3', name: 'Level 1 columns & slab', plannedPct: 60, actualPct: 48, rainDays: 6, lateDeliveries: 3, changeOrders: 2, crewChange: -15 },
    { id: 'MS4', name: 'Blockwork levels 1–2', plannedPct: 20, actualPct: 18, rainDays: 4, lateDeliveries: 1, changeOrders: 0, crewChange: 0 },
    { id: 'MS5', name: 'Roof structure', plannedPct: 0, actualPct: 0, rainDays: 0, lateDeliveries: 0, changeOrders: 1, crewChange: 0 },
  ],
  elements: [
    { id: 'C1', name: 'Column C1', trade: 'Structure', min: [0, 0, 0], max: [0.4, 0.4, 3.6] },
    { id: 'C2', name: 'Column C2', trade: 'Structure', min: [6, 0, 0], max: [6.4, 0.4, 3.6] },
    { id: 'B2', name: 'Beam B2 (grid A, 1–2)', trade: 'Structure', min: [0, 0, 3.0], max: [6.4, 0.4, 3.6] },
    { id: 'D1', name: 'Supply duct D1', trade: 'HVAC', min: [1.0, -0.5, 2.8], max: [5.0, 0.9, 3.2] },
    { id: 'P1', name: 'Drain pipe P1', trade: 'Plumbing', min: [3.0, 1.2, 2.66], max: [3.15, 3.0, 2.78] },
    { id: 'E1', name: 'Cable tray E1', trade: 'Electrical', min: [0.5, 0.2, 2.0], max: [6.2, 0.5, 2.1] },
  ],
  resolutions: {},
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional project)' }],
});
