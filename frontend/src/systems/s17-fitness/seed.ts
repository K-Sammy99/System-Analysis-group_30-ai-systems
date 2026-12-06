import type { AuditEntry } from '../../core/demoStore';
import type { Assessment, Exercise, MemberFeat, Profile } from './ai';

// Fictional gym "Pulse Fitness, East Legon"; all members invented.

export interface Member extends MemberFeat { id: string; name: string; plan: string; phone?: string; goal?: string; joined?: string; action?: { what: string; by: string; outcome?: string } }
export interface FormReport { clip: string; reps: number; good: number; issues: string[]; at: string }
export interface GymState {
  me: { name: string; profile: Profile; exercises: Exercise[]; logs: { at: string; lines: string[] }[]; reports: FormReport[] };
  members: Member[]; history: number[][][]; capacity: number; audit: AuditEntry[];
  assessments?: Assessment[];
}

const makeHistory = () => {
  let s = 17; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const base = (wd: number, h: number) => {
    const weekend = wd === 0 || wd === 6;
    if (weekend) return 10 + 38 * Math.exp(-((h - 10) ** 2) / 8);
    return 6 + 40 * Math.exp(-((h - 6.5) ** 2) / 1.5) + 68 * Math.exp(-((h - 18) ** 2) / 2.2) + 14 * Math.exp(-((h - 12.5) ** 2) / 1.5);
  };
  return Array.from({ length: 4 }, () => Array.from({ length: 7 }, (_, wd) => Array.from({ length: 18 }, (_, i) => Math.max(0, Math.round(base(wd, i + 5) * (0.85 + r() * 0.3))))));
};

export const seedGym = (): GymState => ({
  me: {
    name: 'Kofi Ampofo',
    profile: { sex: 'male', age: 28, heightCm: 178, weightKg: 80, activity: 1.55, goal: 'maintain' },
    exercises: [{ name: 'Back squat', sets: 3, reps: 8, load: 60 }, { name: 'Bench press', sets: 3, reps: 8, load: 50 }, { name: 'Barbell row', sets: 3, reps: 10, load: 45 }],
    logs: [], reports: [],
  },
  members: [
    { id: 'M1', name: 'Kofi Ampofo', plan: 'Monthly', visits_last_30d: 12, visit_change: 1, tenure_months: 7, has_trainer: 1, classes_last_30d: 2 },
    { id: 'M2', name: 'Esi Nyarko', plan: 'Monthly', visits_last_30d: 2, visit_change: -9, tenure_months: 2, has_trainer: 0, classes_last_30d: 0 },
    { id: 'M3', name: 'Kwame Asiedu', plan: 'Quarterly', visits_last_30d: 4, visit_change: -2, tenure_months: 1.5, has_trainer: 0, classes_last_30d: 0 },
    { id: 'M4', name: 'Abena Darko', plan: 'Annual', visits_last_30d: 15, visit_change: 2, tenure_months: 26, has_trainer: 0, classes_last_30d: 6 },
    { id: 'M5', name: 'Yaw Boateng', plan: 'Monthly', visits_last_30d: 6, visit_change: -4, tenure_months: 4, has_trainer: 0, classes_last_30d: 1 },
    { id: 'M6', name: 'Akosua Frimpong', plan: 'Monthly', visits_last_30d: 9, visit_change: 0, tenure_months: 3, has_trainer: 1, classes_last_30d: 3 },
    { id: 'M7', name: 'Nii Lartey', plan: 'Quarterly', visits_last_30d: 3, visit_change: -1, tenure_months: 9, has_trainer: 0, classes_last_30d: 0 },
    { id: 'M8', name: 'Efua Mensah', plan: 'Annual', visits_last_30d: 18, visit_change: 3, tenure_months: 14, has_trainer: 1, classes_last_30d: 4 },
  ],
  history: makeHistory(), capacity: 80,
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional gym and members)' }],
});
