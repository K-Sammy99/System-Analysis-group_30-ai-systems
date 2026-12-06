import type { AuditEntry } from '../../core/demoStore';
import type { POrder } from './ai';

// Fictional bottling plant "Golden Sip Beverages, Tema".

export interface Machine { id: string; name: string; vibration_rms_mm_s: number; bearing_temp_c: number; motor_current_a: number; hours_since_service: number; workOrder?: string }
export interface BatchRec { id: string; speed: number; syrupTemp: number; co2: number; humidity: number; nozzleHours: number; defectRate: number }
export interface Reject { id: string; bottleId: string; fillY: number; cap: boolean; reasons: string[]; qa?: 'Confirmed' | 'False reject' }
export interface MfgState {
  machines: Machine[]; batches: BatchRec[]; orders: POrder[]; rejects: Reject[];
  counts: { inspected: number; rejected: number }; downtimeMin: number; stoppages: { at: string; reason: string; minutes: number }[];
  batchStatus: 'Running' | 'Released' | 'On hold'; scheduleApproved: boolean; audit: AuditEntry[];
}

const makeBatches = (): BatchRec[] => {
  let s = 41; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: 24 }, (_, i) => {
    const speed = 260 + Math.round(r() * 90), syrupTemp = 4 + r() * 4, co2 = 2.6 + r() * 0.6, humidity = 55 + r() * 30, nozzleHours = Math.round(r() * 400);
    const defectRate = Math.max(0.002, 0.004 + (speed - 260) * 0.00022 + (syrupTemp - 4) * 0.0012 + nozzleHours * 0.000012 + (r() - 0.5) * 0.006);
    return { id: `B-${2184 + i}`, speed, syrupTemp: +syrupTemp.toFixed(1), co2: +co2.toFixed(2), humidity: Math.round(humidity), nozzleHours, defectRate: +defectRate.toFixed(4) };
  });
};

export const seedMfg = (): MfgState => ({
  machines: [
    { id: 'M1', name: 'Filler main drive', vibration_rms_mm_s: 3.1, bearing_temp_c: 58, motor_current_a: 10.6, hours_since_service: 420 },
    { id: 'M2', name: 'Capper motor', vibration_rms_mm_s: 7.4, bearing_temp_c: 71, motor_current_a: 12.4, hours_since_service: 1650 },
    { id: 'M3', name: 'Conveyor drive', vibration_rms_mm_s: 2.4, bearing_temp_c: 52, motor_current_a: 9.8, hours_since_service: 900 },
    { id: 'M4', name: 'Labeller motor', vibration_rms_mm_s: 4.6, bearing_temp_c: 63, motor_current_a: 11.1, hours_since_service: 1200 },
  ],
  batches: makeBatches(),
  orders: [
    { id: 'PO-1', product: 'Golden Malt', ml: 330, qty: 36000, dueH: 3 },
    { id: 'PO-2', product: 'Pineapple Fizz', ml: 500, qty: 24000, dueH: 6 },
    { id: 'PO-3', product: 'Cola Classic', ml: 330, qty: 30000, dueH: 8 },
    { id: 'PO-4', product: 'Ginger Zing', ml: 1000, qty: 12000, dueH: 9 },
    { id: 'PO-5', product: 'Orange Burst', ml: 500, qty: 18000, dueH: 9 },
    { id: 'PO-6', product: 'Golden Malt', ml: 330, qty: 24000, dueH: 11 },
    { id: 'PO-7', product: 'Soda Water', ml: 1000, qty: 9000, dueH: 12.5 },
  ],
  rejects: [],
  counts: { inspected: 1240, rejected: 18 },
  downtimeMin: 52,
  stoppages: [{ at: new Date(Date.now() - 3 * 3600e3).toISOString(), reason: 'Label roll change', minutes: 22 }, { at: new Date(Date.now() - 1.5 * 3600e3).toISOString(), reason: 'Bottle jam at capper', minutes: 30 }],
  batchStatus: 'Running',
  scheduleApproved: false,
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional bottling line)' }],
});
