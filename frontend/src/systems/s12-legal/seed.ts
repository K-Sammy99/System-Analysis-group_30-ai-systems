import type { AuditEntry } from '../../core/demoStore';
import type { StdClause } from './ai';

// Fictional companies and contracts. Not legal advice; standard clauses are simplified illustrations.

export const SAMPLE_CONTRACT = `SUPPLY AND SERVICES AGREEMENT

This Agreement is made between Kente Office Supplies Ltd ("Supplier") and Brightpath Logistics Ltd ("Customer") and is effective from 1 December 2026.

1. Term. This Agreement has an initial term of twelve (12) months. It shall automatically renew for successive periods of twelve (12) months unless either party gives written notice of non-renewal not less than ninety (90) days before the end of the then-current term.

2. Payment. Customer shall pay all invoices within fourteen (14) days of the invoice date. Late payments shall attract interest at 5% per month until paid in full.

3. Prices. Supplier may increase prices at any time on thirty (30) days' written notice to Customer.

4. Indemnity and Liability. Customer shall indemnify and hold harmless the Supplier against any and all losses, claims and expenses arising in connection with this Agreement. The Supplier's total liability under this Agreement shall not exceed the fees paid by Customer in the preceding one (1) month.

5. Termination. Supplier may terminate this Agreement for convenience on seven (7) days' written notice. Customer may terminate this Agreement only for material breach by Supplier that is not remedied within thirty (30) days of notice.

6. Confidentiality. Each party shall keep the other party's confidential information secret for a period of three (3) years after termination of this Agreement.

7. Data Protection. Supplier shall notify Customer of any personal data breach within seventy-two (72) hours of becoming aware of it.

8. Insurance. Customer shall maintain public liability insurance and provide a copy of the certificate to Supplier by 31 January 2027.

9. Reporting. Supplier shall deliver a service performance report within ten (10) days of the end of each quarter.

10. Governing Law. This Agreement shall be governed by the laws of England and disputes shall be resolved exclusively in the courts of London.`;

export const LIBRARY: StdClause[] = [
  { id: 'S1', title: 'Renewal by written agreement', category: 'Term', text: 'This Agreement ends at the end of the initial term unless both parties agree in writing to renew it. Either party may give written notice of non-renewal at least thirty (30) days before the end of the term.' },
  { id: 'S2', title: 'Late payment interest at policy rate', category: 'Payment', text: 'Late payments attract simple interest at the Bank of Ghana policy rate plus two percent (2%) a year from the due date until payment.' },
  { id: 'S3', title: 'Annual price review capped at inflation', category: 'Prices', text: 'Supplier may increase prices once in each year of the term on sixty (60) days written notice, by no more than the annual consumer price inflation published by the Ghana Statistical Service. Customer may terminate without penalty if it does not accept the increase.' },
  { id: 'S4', title: 'Mutual indemnity', category: 'Liability', text: 'Each party shall indemnify the other against losses arising from its own breach of this Agreement, negligence or wilful misconduct.' },
  { id: 'S5', title: 'Liability cap of twelve months fees', category: 'Liability', text: 'Each party’s total liability is limited to the fees paid or payable in the twelve (12) months before the claim, except for fraud, death or personal injury, breach of confidentiality or data protection, for which liability is not limited.' },
  { id: 'S6', title: 'Mutual termination for convenience', category: 'Termination', text: 'Either party may terminate this Agreement for convenience by giving the other party sixty (60) days written notice. Either party may terminate immediately for material breach not remedied within thirty (30) days of notice.' },
  { id: 'S7', title: 'Ghanaian law and arbitration in Accra', category: 'Disputes', text: 'This Agreement is governed by the laws of Ghana. Disputes shall first be negotiated in good faith and, failing settlement within thirty days, referred to arbitration in Accra under the Alternative Dispute Resolution Act, 2010 (Act 798).' },
  { id: 'S8', title: 'Confidentiality', category: 'Confidentiality', text: 'Each party shall keep confidential information of the other party secret and use it only for this Agreement during the term and for three (3) years after it ends.' },
  { id: 'S9', title: 'Data protection', category: 'Data', text: 'Each party shall comply with the Data Protection Act, 2012 (Act 843), process personal data only on documented instructions and notify the other party of any personal data breach without undue delay and within seventy-two hours.' },
  { id: 'S10', title: 'Force majeure', category: 'General', text: 'Neither party is liable for delay caused by events beyond its reasonable control, including floods, fire, strikes or government action, provided it notifies the other party promptly.' },
  { id: 'S11', title: 'Intellectual property licence', category: 'IP', text: 'Each party keeps ownership of its intellectual property. Supplier grants Customer a non-exclusive licence to use deliverables for its business.' },
  { id: 'S12', title: 'Non-solicitation', category: 'General', text: 'During the term and for six (6) months after, neither party shall solicit the other party’s employees directly involved in the services.' },
];

export type Decision = 'Accept risk' | 'Replace with standard clause' | 'Negotiate';
export interface ContractRec {
  id: string; title: string; counterparty: string; text: string; source: string;
  status: 'Analysed' | 'In review' | 'Approved with changes' | 'Approved as is';
  decisions: Record<string, { decision: Decision; std?: string; note?: string }>; reviewer?: string; at: string;
}
export interface ObligationRec { id: string; contract: string; text: string; owner: string; due?: string; recurrence?: string; kind: string; status: 'Open' | 'Done'; evidence?: string }
export interface LegalState { contracts: ContractRec[]; obligations: ObligationRec[]; audit: AuditEntry[] }

const dayOffset = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export const seedLegal = (): LegalState => ({
  contracts: [{ id: 'C-101', title: 'Office lease – Ridge Towers, 4th floor', counterparty: 'Ridge Towers Properties Ltd', text: '', source: 'Signed 2025 (reviewed earlier)', status: 'Approved with changes', decisions: {}, reviewer: 'Lawyer Mansa Owusu', at: new Date(Date.now() - 300 * 864e5).toISOString() }],
  obligations: [
    { id: 'O-1', contract: 'C-101', text: 'Renew fire safety certificate for the 4th floor (lease clause 9.2)', owner: 'Customer', due: dayOffset(-3), kind: 'Deadline', status: 'Open' },
    { id: 'O-2', contract: 'C-101', text: 'Give notice if rent review is disputed (lease clause 5.4)', owner: 'Customer', due: dayOffset(20), kind: 'Deadline', status: 'Open' },
    { id: 'O-3', contract: '—', text: 'Renew registration with the Data Protection Commission (sample regulatory item)', owner: 'Customer', due: dayOffset(75), kind: 'Deadline', status: 'Open' },
  ],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional companies and contracts)' }],
});
