import type { AuditEntry } from '../../core/demoStore';
import { triage, type Clinic, type TriageInput, type Urgency } from './ai';

// Fictional sample records for Ridgeview District Hospital (not a real hospital).

export interface Patient { id: string; name: string; sex: 'M' | 'F'; dob: string; phone: string; nhis?: string; allergies?: string; priorNoShows: number; distanceKm: number; smsOptIn: boolean }
export interface Appointment {
  id: string; patientId: string; clinic: Clinic; doctor: string; slot: string;
  status: 'Booked' | 'Waiting' | 'In consultation' | 'Completed' | 'Missed';
  triage: TriageInput; aiUrgency: Urgency; aiClinic: Clinic; aiRules: string[];
  finalUrgency?: Urgency; reviewedBy?: string; noShowProb: number; reminders: number;
}
export interface RxItem { drugId: string; dosage: string; qty: number }
export interface Prescription { id: string; apptId: string; patientId: string; doctor: string; items: RxItem[]; status: 'Pending' | 'Dispensed'; issuedAt: string; diagnosis: string }
export interface Drug { id: string; name: string; form: string; stock: number; reorderLevel: number; leadDays: number; history: number[] }
export interface Lab { id: string; patientId: string; panel: string; values: Record<string, number>; draft?: string; approvedText?: string; approvedBy?: string; status: 'Awaiting review' | 'Released' }
export interface HospitalState {
  patients: Patient[]; appointments: Appointment[]; prescriptions: Prescription[]; drugs: Drug[]; labs: Lab[]; audit: AuditEntry[];
  orders: { id: string; drugId: string; qty: number; at: string }[];
}

export const DOCTORS: Record<Clinic, string> = {
  'General OPD': 'Dr. Esi Owusu', Paediatrics: 'Dr. Yaw Darko', Maternity: 'Dr. Abena Ansah',
  'Medical (Internal Medicine)': 'Dr. Kojo Mensah', Surgical: 'Dr. Nana Boateng', 'Emergency Unit': 'Dr. Akua Frimpong',
};

const at = (dayOffset: number, h: number, m = 0) => {
  const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d.toISOString();
};

/** Deterministic monthly dispensing history (24 months ending last month) with seasonality. */
const series = (base: number, trend: number, amp: number, peakMonth: number, noiseSeed: number) => {
  const now = new Date();
  let s = noiseSeed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  return Array.from({ length: 24 }, (_, i) => {
    const month = (now.getMonth() - 24 + i + 24) % 12;
    const season = Math.cos(((month - peakMonth) / 12) * 2 * Math.PI);
    return Math.max(5, Math.round(base + trend * i + amp * season + rnd() * base * 0.12));
  });
};

const mk = (id: string, patientId: string, dayOffset: number, hour: number, t: TriageInput, status: Appointment['status'], noShowProb: number, confirmed?: Urgency): Appointment => {
  const r = triage(t);
  return {
    id, patientId, clinic: r.clinic, doctor: DOCTORS[r.clinic], slot: at(dayOffset, hour, hour % 2 ? 30 : 0), status, triage: t,
    aiUrgency: r.urgency, aiClinic: r.clinic, aiRules: r.rules, finalUrgency: confirmed, reviewedBy: confirmed ? DOCTORS[r.clinic] : undefined, noShowProb, reminders: noShowProb >= 0.35 ? 2 : 0,
  };
};

export const seedHospital = (): HospitalState => ({
  patients: [
    { id: 'P-1001', name: 'Kwame Mensah', sex: 'M', dob: '1968-03-14', phone: '0244 112 233', nhis: 'NH-48211907', priorNoShows: 0, distanceKm: 4.2, smsOptIn: true },
    { id: 'P-1002', name: 'Ama Serwaa', sex: 'F', dob: '1994-07-02', phone: '0201 556 778', nhis: 'NH-50219344', allergies: 'Penicillin', priorNoShows: 1, distanceKm: 11.5, smsOptIn: true },
    { id: 'P-1003', name: 'Kofi Boateng', sex: 'M', dob: '2001-11-20', phone: '0559 300 412', priorNoShows: 2, distanceKm: 23, smsOptIn: false },
    { id: 'P-1004', name: 'Efua Asante', sex: 'F', dob: '2022-05-09', phone: '0277 980 115', nhis: 'NH-61002235', priorNoShows: 0, distanceKm: 6.8, smsOptIn: true },
    { id: 'P-1005', name: 'Yaa Agyeman', sex: 'F', dob: '1955-01-30', phone: '0243 771 904', nhis: 'NH-30118456', priorNoShows: 0, distanceKm: 2.1, smsOptIn: true },
  ],
  appointments: [
    mk('A-2001', 'P-1001', 0, 8, { symptoms: ['dizzy', 'headache'], redFlags: ['chest'], days: 1, ageGroup: 'adult' }, 'Waiting', 0.08, 'Emergency'),
    mk('A-2002', 'P-1002', 0, 9, { symptoms: ['fever', 'chills', 'headache', 'bodypain', 'vomit'], redFlags: [], days: 3, ageGroup: 'adult', temperature: 39.2 }, 'Waiting', 0.18),
    mk('A-2003', 'P-1003', 0, 10, { symptoms: ['cough', 'sorethroat'], redFlags: [], days: 4, ageGroup: 'adult', temperature: 37.2 }, 'Booked', 0.47),
    mk('A-2004', 'P-1004', 0, 11, { symptoms: ['fever', 'diarrhoea', 'vomit'], redFlags: [], days: 2, ageGroup: 'child', temperature: 38.4 }, 'Waiting', 0.12),
    mk('A-2005', 'P-1005', 1, 9, { symptoms: ['dizzy', 'headache', 'bodypain'], redFlags: [], days: 8, ageGroup: 'elderly' }, 'Booked', 0.09),
  ],
  prescriptions: [
    { id: 'RX-3001', apptId: 'A-1990', patientId: 'P-1005', doctor: 'Dr. Kojo Mensah', diagnosis: 'Hypertension, review', status: 'Pending', issuedAt: at(0, 7, 40),
      items: [{ drugId: 'D-06', dosage: '5 mg once daily', qty: 30 }] },
  ],
  drugs: [
    { id: 'D-01', name: 'Artemether-Lumefantrine 20/120 mg', form: 'Tablets (pack of 24)', stock: 280, reorderLevel: 200, leadDays: 14, history: series(380, 4, 170, 7, 11) },
    { id: 'D-02', name: 'Paracetamol 500 mg', form: 'Tablets (pack of 100)', stock: 1450, reorderLevel: 600, leadDays: 7, history: series(820, 6, 140, 7, 23) },
    { id: 'D-03', name: 'Amoxicillin 500 mg', form: 'Capsules (pack of 21)', stock: 460, reorderLevel: 180, leadDays: 10, history: series(240, 2, 45, 0, 37) },
    { id: 'D-04', name: 'Oral Rehydration Salts', form: 'Sachets (box of 50)', stock: 95, reorderLevel: 80, leadDays: 7, history: series(120, 1, 40, 6, 41) },
    { id: 'D-05', name: 'Metformin 500 mg', form: 'Tablets (pack of 56)', stock: 420, reorderLevel: 150, leadDays: 14, history: series(160, 3, 8, 3, 53) },
    { id: 'D-06', name: 'Amlodipine 5 mg', form: 'Tablets (pack of 30)', stock: 260, reorderLevel: 120, leadDays: 14, history: series(150, 2, 6, 1, 67) },
  ],
  labs: [
    { id: 'L-4001', patientId: 'P-1002', panel: 'Full blood count', values: { hb: 10.4, wbc: 6.2, plt: 112 }, status: 'Awaiting review' },
    { id: 'L-4002', patientId: 'P-1005', panel: 'Blood sugar & kidney', values: { fbs: 6.4, creat: 84 }, status: 'Released',
      approvedText: 'Your fasting blood sugar is a little above normal at 6.4 mmol/L (normal 3.9–5.6). This is not diabetes, but we will recheck it in 3 months. Your kidney test (creatinine 84) is normal.', approvedBy: 'Dr. Kojo Mensah' },
  ],
  orders: [],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional records)' }],
});
