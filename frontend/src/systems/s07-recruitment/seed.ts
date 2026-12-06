import type { AuditEntry } from '../../core/demoStore';
import type { Job } from './ai';

// Fictional jobs, applicants and employees at "Volta Data Services Ltd".

export interface Applicant { id: string; jobId: string; alias: string; cv: string; answers: string[]; status: 'New' | 'Shortlisted' | 'Rejected' | 'Interview booked'; reason?: string; interview?: { at: string; panel: string }; source: 'seed' | 'upload'; gender: 'F' | 'M' }
export interface Employee { id: string; name: string; dept: string; tenure_years: number; overtime_hours_month: number; satisfaction_1_5: number; months_since_raise: number; commute_minutes: number; plan?: string }
export interface HrState { jobs: (Job & { advert: string; status: 'Draft' | 'Published' })[]; applicants: Applicant[]; employees: Employee[]; audit: AuditEntry[] }

export const SAMPLE_CV = `Kwame Ofori
Accra · kwame.ofori@example.com · 024 555 0101
PROFILE
Data analyst with 4 years of experience turning messy sales data into clear dashboards for managers.
SKILLS
SQL (PostgreSQL, MySQL), Python (pandas, numpy), Power BI, Excel pivot tables, statistics and regression, report writing.
EXPERIENCE
Data Analyst, Sunrise FMCG Ltd, 2021–present: built Power BI dashboards used by 40 sales staff; automated weekly reports with Python.
Junior Analyst, Coastline Bank, 2020–2021: reconciled transaction data in SQL and Excel.
EDUCATION
BSc Statistics, University of Cape Coast`;

export const seedHr = (): HrState => ({
  jobs: [
    { id: 'J1', title: 'Data Analyst (Accra)', required: ['SQL', 'Python', 'Power BI', 'Statistics'], minYears: 3, status: 'Published',
      description: 'Analyse sales and operations data, build dashboards, write clear reports for managers and automate recurring analysis.',
      advert: 'We need a data analyst to analyse sales data, build dashboards and present findings to managers. You will automate reports and support decisions across the business.' },
    { id: 'J2', title: 'Frontend Developer', required: ['JavaScript', 'React', 'REST APIs', 'Git'], minYears: 2, status: 'Draft',
      description: 'Build responsive web interfaces in React, integrate REST APIs and collaborate through Git code reviews.',
      advert: 'Looking for a young and energetic rockstar developer who is a digital native and thrives in a competitive culture. He will build our React apps.' },
  ],
  applicants: [
    { id: 'C1', jobId: 'J1', alias: 'Candidate A', gender: 'F', source: 'seed', status: 'New', cv: 'Analyst with 5 years experience. SQL server and postgres queries, Python pandas, Power BI dashboards, regression and hypothesis test work, stakeholder presentations.', answers: ['I removed duplicates, filled missing values, standardised date formats and validated totals against the source.', 'I would use a simple chart, avoid jargon and finish with a recommended action and its impact on revenue.', 'I want to grow my skills and contribute to a team with real impact on customers.'] },
    { id: 'C2', jobId: 'J1', alias: 'Candidate B', gender: 'M', source: 'seed', status: 'New', cv: 'Customer service officer with 6 years experience in a call centre. Excel spreadsheets and report writing. Keen to move into data.', answers: ['I checked the spreadsheet.', 'Explain clearly.', 'Good company.'] },
    { id: 'C3', jobId: 'J1', alias: 'Candidate C', gender: 'M', source: 'seed', status: 'New', cv: 'Junior data analyst, 2 years. MySQL, Python and numpy, statistics coursework, Excel pivot table reports; learning Power BI.', answers: ['I found missing values and blank rows, removed duplicates and checked the totals.', 'Use a dashboard and plain language, then a recommendation.', 'I want to learn and develop with a strong team.'] },
    { id: 'C4', jobId: 'J1', alias: 'Candidate D', gender: 'F', source: 'seed', status: 'New', cv: 'Accountant, 7 years experience in IFRS reporting, general ledger reconciliation and Excel. Some SQL for extracting ledger data.', answers: ['I validated ledger extracts, removed duplicates and standardised account codes.', 'A short visual summary with the cost impact and a clear decision.', 'I want to contribute my experience and grow into analytics.'] },
  ],
  employees: [
    { id: 'E1', name: 'Abena Mensah', dept: 'Finance', tenure_years: 2.5, overtime_hours_month: 36, satisfaction_1_5: 2.1, months_since_raise: 30, commute_minutes: 95 },
    { id: 'E2', name: 'Kojo Asamoah', dept: 'Engineering', tenure_years: 6, overtime_hours_month: 8, satisfaction_1_5: 4.2, months_since_raise: 6, commute_minutes: 30 },
    { id: 'E3', name: 'Esi Owusu', dept: 'Finance', tenure_years: 1.2, overtime_hours_month: 28, satisfaction_1_5: 2.8, months_since_raise: 14, commute_minutes: 70 },
    { id: 'E4', name: 'Yaw Darko', dept: 'Sales', tenure_years: 3.5, overtime_hours_month: 12, satisfaction_1_5: 3.6, months_since_raise: 18, commute_minutes: 45 },
    { id: 'E5', name: 'Akosua Boateng', dept: 'Operations', tenure_years: 9, overtime_hours_month: 4, satisfaction_1_5: 4.6, months_since_raise: 10, commute_minutes: 20 },
    { id: 'E6', name: 'Kwesi Appiah', dept: 'Engineering', tenure_years: 0.8, overtime_hours_month: 30, satisfaction_1_5: 3.0, months_since_raise: 9, commute_minutes: 110 },
  ],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional company)' }],
});
