import type { AuditEntry } from '../../core/demoStore';
import type { Pt, Telemetry } from './ai';

// Fictional deliveries around Kumasi (coordinates approximate, for demonstration only).

export interface Order extends Pt { tracking: string; customer: string; weightKg: number; status: 'Pending' | 'Planned' | 'Out for delivery' | 'Delivered'; tripId?: string; deliveredTo?: string }
export interface Vehicle { id: string; plate: string; model: string; capacityKg: number; heavy: boolean; telemetry: Telemetry; serviceBooked?: string }
export interface Driver { id: string; name: string; hoursToday: number; hoursSinceBreak: number; nightHours: number; harshPer100: number }
export interface Trip { id: string; vehicleId: string; driverId: string; stopIds: string[]; enteredKm: number; plannedKm: number; started: boolean; progress: number }
export interface LogisticsState { orders: Order[]; vehicles: Vehicle[]; drivers: Driver[]; trips: Trip[]; fuel: { at: string; litres: number; driverId: string }[]; audit: AuditEntry[] }

export const seedLogistics = (): LogisticsState => ({
  orders: [
    { id: 'O1', tracking: 'KT-1041', name: 'Adum Pharmacy', customer: 'Adum Pharmacy', lat: 6.6930, lng: -1.6243, weightKg: 120, status: 'Pending' },
    { id: 'O2', tracking: 'KT-1042', name: 'Suame Auto Parts', customer: 'Suame Auto Parts', lat: 6.7213, lng: -1.6302, weightKg: 340, status: 'Pending' },
    { id: 'O3', tracking: 'KT-1043', name: 'KNUST Bookshop', customer: 'KNUST Bookshop', lat: 6.6745, lng: -1.5716, weightKg: 80, status: 'Pending' },
    { id: 'O4', tracking: 'KT-1044', name: 'Bantama Market', customer: 'Bantama Traders', lat: 6.7031, lng: -1.6386, weightKg: 260, status: 'Pending' },
    { id: 'O5', tracking: 'KT-1045', name: 'Ahodwo Mall', customer: 'Ahodwo Mall', lat: 6.6623, lng: -1.6253, weightKg: 150, status: 'Pending' },
    { id: 'O6', tracking: 'KT-1046', name: 'Tafo Clinic', customer: 'Tafo Community Clinic', lat: 6.7286, lng: -1.6122, weightKg: 60, status: 'Pending' },
    { id: 'O7', tracking: 'KT-1047', name: 'Santasi Depot', customer: 'Santasi Wholesale', lat: 6.6740, lng: -1.6510, weightKg: 410, status: 'Pending' },
    { id: 'O8', tracking: 'KT-1048', name: 'Airport Roundabout', customer: 'Airport Pharmacy', lat: 6.7071, lng: -1.5930, weightKg: 90, status: 'Pending' },
  ],
  vehicles: [
    { id: 'V1', plate: 'GT-4821-24', model: 'Isuzu NPR 4-tonne', capacityKg: 4000, heavy: true, telemetry: { engineTemp: 104, brakeWear: 87, coolantKpa: 96, kmSinceService: 8800 } },
    { id: 'V2', plate: 'AS-2210-23', model: 'Toyota Hiace van', capacityKg: 1200, heavy: false, telemetry: { engineTemp: 91, brakeWear: 42, coolantKpa: 110, kmSinceService: 4200 } },
    { id: 'V3', plate: 'GR-7715-22', model: 'Kia K2700', capacityKg: 1800, heavy: false, telemetry: { engineTemp: 93, brakeWear: 55, coolantKpa: 108, kmSinceService: 11600 } },
    { id: 'V4', plate: 'AS-9002-24', model: 'Isuzu NPR 4-tonne', capacityKg: 4000, heavy: true, telemetry: { engineTemp: 90, brakeWear: 30, coolantKpa: 112, kmSinceService: 2100 } },
    { id: 'V5', plate: 'GW-3318-23', model: 'Toyota Hiace van', capacityKg: 1200, heavy: false, telemetry: { engineTemp: 89, brakeWear: 61, coolantKpa: 109, kmSinceService: 6400 } },
  ],
  drivers: [
    { id: 'D1', name: 'Kofi Asante', hoursToday: 3.5, hoursSinceBreak: 1.5, nightHours: 0, harshPer100: 1.2 },
    { id: 'D2', name: 'Yaw Mensah', hoursToday: 9.5, hoursSinceBreak: 4.2, nightHours: 1.5, harshPer100: 3.8 },
    { id: 'D3', name: 'Abena Ofori', hoursToday: 6, hoursSinceBreak: 2.5, nightHours: 0, harshPer100: 2.4 },
  ],
  trips: [],
  fuel: [],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional orders around Kumasi)' }],
});
