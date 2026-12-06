import type { AuditEntry } from '../../core/demoStore';
import type { ClaimFacts, Estimate } from './ai';

// Fictional insurer "Harmattan Mutual"; all people, vehicles, garages and numbers invented.

export interface Policy { no: string; holder: string; phone: string; vehicle: string; reg: string; value: number; startDaysAgo: number; premium: number }
export interface Claim {
  no: string; policy: string; description: string; photo: string; facts: ClaimFacts; injury: boolean; estimate: Estimate | null; amount: number;
  garage: string; witnessPhone: string; claimantPhone: string;
  status: 'Paid (auto)' | 'With adjuster' | 'With investigator' | 'Approved' | 'Paid' | 'Declined' | 'Cleared – back to adjuster' | 'Fraud confirmed';
  reason?: string; at: string;
}
export interface InsState { policies: Policy[]; claims: Claim[]; audit: AuditEntry[] }

const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const est = (lines: [string, 'Repair' | 'Replace', number][]): Estimate => ({ lines: lines.map(([panel, action, cost]) => ({ panel, share: action === 'Replace' ? 0.4 : 0.1, action, cost })), total: lines.reduce((s, l) => s + l[2], 0) });

export const seedIns = (): InsState => ({
  policies: [
    { no: 'POL-2207', holder: 'Esi Quaye', phone: '024 123 4567', vehicle: 'Toyota Corolla 2018', reg: 'GR 4417-21', value: 120000, startDaysAgo: 400, premium: 4752 },
    { no: 'POL-2291', holder: 'Kojo Ampah', phone: '055 201 7788', vehicle: 'Hyundai Elantra 2016', reg: 'GE 2210-19', value: 85000, startDaysAgo: 12, premium: 4208 },
    { no: 'POL-2293', holder: 'Abena Sackey', phone: '020 999 1234', vehicle: 'Kia Picanto 2019', reg: 'GW 881-20', value: 60000, startDaysAgo: 19, premium: 2970 },
    { no: 'POL-2104', holder: 'Yaw Frimpong', phone: '026 400 3311', vehicle: 'Nissan Almera 2017', reg: 'AS 5521-17', value: 70000, startDaysAgo: 700, premium: 2600 },
  ],
  claims: [
    { no: 'CL-3015', policy: 'POL-2104', description: 'Reversed into a pole at the mall car park', photo: 'scratch', facts: { days_since_policy_start: 640, claim_to_value_ratio: 0.016, prior_claims_2y: 0, days_to_report: 1, night_incident: 0, police_report: 0 }, injury: false,
      estimate: est([['Rear bumper & quarter', 'Repair', 1000]]), amount: 1000, garage: 'Ridge Auto Works', witnessPhone: '', claimantPhone: '026 400 3311', status: 'Paid (auto)', at: ago(60) },
    { no: 'CL-3016', policy: 'POL-2104', description: 'Side-swiped by a trotro at Kaneshie', photo: '', facts: { days_since_policy_start: 690, claim_to_value_ratio: 0.08, prior_claims_2y: 1, days_to_report: 2, night_incident: 0, police_report: 1 }, injury: false,
      estimate: est([['Front wing & door', 'Replace', 4500], ['Rear door', 'Repair', 1100]]), amount: 5600, garage: 'Quick Fix Motors, Kasoa', witnessPhone: '', claimantPhone: '026 400 3311', status: 'With adjuster', at: ago(3) },
    { no: 'CL-3021', policy: 'POL-2291', description: 'Hit by unknown vehicle at night on the Kasoa road; other driver fled', photo: '', facts: { days_since_policy_start: 12, claim_to_value_ratio: 0.42, prior_claims_2y: 1, days_to_report: 9, night_incident: 1, police_report: 0 }, injury: false,
      estimate: est([['Front bumper', 'Replace', 2800], ['Front wing & door', 'Replace', 4500], ['Rear door', 'Replace', 4200], ['Rear bumper & quarter', 'Replace', 3600]]), amount: 35700, garage: 'Quick Fix Motors, Kasoa', witnessPhone: '020 555 0101', claimantPhone: '055 201 7788', status: 'With investigator', at: ago(1) },
    { no: 'CL-3022', policy: 'POL-2293', description: 'Collision at night near Kasoa toll; third party drove off', photo: '', facts: { days_since_policy_start: 19, claim_to_value_ratio: 0.38, prior_claims_2y: 0, days_to_report: 6, night_incident: 1, police_report: 0 }, injury: false,
      estimate: est([['Front bumper', 'Replace', 2800], ['Front wing & door', 'Replace', 4500]]), amount: 22800, garage: 'Quick Fix Motors, Kasoa', witnessPhone: '020 555 0101', claimantPhone: '020 999 1234', status: 'With investigator', at: ago(1) },
  ],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional insurer and claims)' }],
});
