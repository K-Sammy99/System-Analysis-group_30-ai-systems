import attritionJson from './attrition_model.json';
import { predictLogistic, type LinearModel } from '../model';
import { tfidfSimilarity } from '../text';

// System 07 AI modules.

// ---------------------------------------------- 1. CV matcher (Rules: skills + TF-IDF + experience)
export const SKILLS: Record<string, string[]> = {
  SQL: ['sql', 'mysql', 'postgres', 'postgresql', 'sql server', 't-sql'],
  Python: ['python', 'pandas', 'numpy'],
  'Power BI': ['power bi', 'powerbi'],
  Excel: ['excel', 'spreadsheets', 'vlookup', 'pivot table'],
  Statistics: ['statistics', 'statistical', 'regression', 'hypothesis test'],
  JavaScript: ['javascript', 'js', 'typescript', 'node.js', 'nodejs'],
  React: ['react', 'react.js', 'reactjs', 'next.js'],
  'REST APIs': ['rest api', 'restful', 'api design', 'rest apis'],
  Git: ['git', 'github', 'gitlab', 'version control'],
  Accounting: ['accounting', 'ifrs', 'bookkeeping', 'reconciliation', 'general ledger'],
  'Customer service': ['customer service', 'customer support', 'client service', 'call centre', 'call center'],
  Communication: ['communication', 'presentation', 'report writing', 'stakeholder'],
};
export const extractSkills = (text: string) => {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9+#. ]/g, ' ').replace(/\s+/g, ' ')} `;
  return Object.entries(SKILLS).filter(([, syn]) => syn.some((s) => t.includes(` ${s} `) || t.includes(` ${s}.`) || t.includes(` ${s},`))).map(([k]) => k);
};
export const extractYears = (text: string) => {
  const m = [...text.toLowerCase().matchAll(/(\d{1,2})\+?\s*(?:years?|yrs?)/g)].map((x) => Number(x[1])).filter((n) => n < 45);
  return m.length ? Math.max(...m) : 0;
};
/** Removes details the matcher must not see (names line, emails, phones, age, gender, DOB). */
// Removes the candidate's name (a CV's first line, or a 'Name:' line), contact details and protected characteristics.
export const anonymise = (text: string) => text
  .replace(/^\s*(name\s*:\s*)?[A-Z][a-zA-Z'’-]+(\s+[A-Z][a-zA-Z'’-]+){1,3}\s*$/m, '[name]').replace(/^\s*name\s*:[^\n]*/gim, '[name]')
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/\+?\d[\d\s-]{8,}\d/g, '[phone]')
  .replace(/\b(age|aged|date of birth|dob|gender|sex|marital status)\b[^\n]*/gi, '[removed]');

export interface Job { id: string; title: string; required: string[]; minYears: number; description: string }
export const matchCv = (cv: string, job: Job) => {
  const clean = anonymise(cv);
  const skills = extractSkills(clean);
  const matched = job.required.filter((r) => skills.includes(r));
  const missing = job.required.filter((r) => !skills.includes(r));
  const years = extractYears(clean);
  const sim = tfidfSimilarity([clean, job.description + ' ' + job.required.join(' '), 'unrelated filler'])(0, 1);
  const coverage = matched.length / Math.max(1, job.required.length);
  const exp = Math.min(1, years / Math.max(1, job.minYears));
  const score = Math.round(100 * (0.5 * coverage + 0.3 * Math.min(1, sim / 0.35) + 0.2 * exp));
  return { score, matched, missing, extra: skills.filter((s) => !job.required.includes(s)), years, similarity: sim, parts: { coverage, sim, exp } };
};

// ---------------------------------------------- 2. Screening assistant (Rules, LLM optional)
export const SCREENING = [
  { q: 'Describe a time you cleaned messy data. What steps did you take?', concepts: [['duplicate', 'duplicates'], ['missing', 'null', 'blank'], ['format', 'standardis', 'standardiz'], ['validate', 'check', 'verify']] },
  { q: 'How would you explain a finding to a non-technical manager?', concepts: [['chart', 'visual', 'graph', 'dashboard'], ['simple', 'plain', 'jargon'], ['recommend', 'action', 'decision'], ['impact', 'cost', 'revenue', 'customers']] },
  { q: 'Why do you want to work with us?', concepts: [['mission', 'purpose', 'impact', 'customers'], ['learn', 'grow', 'develop'], ['team', 'collaborat'], ['skill', 'experience', 'contribute']] },
];
export const scoreAnswers = (answers: string[]) => SCREENING.map((s, i) => {
  const a = (answers[i] ?? '').toLowerCase();
  const hits = s.concepts.map((c) => c.some((w) => a.includes(w)));
  const words = a.split(/\s+/).filter(Boolean).length;
  return { score: words < 6 ? 0 : hits.filter(Boolean).length, of: s.concepts.length, hits };
});

// ---------------------------------------------- 3. Attrition (Trained model)
export const ATTRITION_MODEL = attritionJson as LinearModel;
export const attritionRisk = (e: { tenure_years: number; overtime_hours_month: number; satisfaction_1_5: number; months_since_raise: number; commute_minutes: number }) => predictLogistic(ATTRITION_MODEL, e);

// ---------------------------------------------- 4. Bias-free advert checker (Rules)
export const BIAS_TERMS: { term: string; type: 'gender-coded' | 'age-coded' | 'exclusionary'; suggest: string }[] = [
  { term: 'rockstar', type: 'gender-coded', suggest: 'skilled professional' },
  { term: 'ninja', type: 'gender-coded', suggest: 'expert' },
  { term: 'aggressive', type: 'gender-coded', suggest: 'ambitious' },
  { term: 'dominant', type: 'gender-coded', suggest: 'leading' },
  { term: 'competitive', type: 'gender-coded', suggest: 'high-performing' },
  { term: 'manpower', type: 'gender-coded', suggest: 'workforce' },
  { term: 'chairman', type: 'gender-coded', suggest: 'chairperson' },
  { term: 'he will', type: 'gender-coded', suggest: 'you will' },
  { term: 'young', type: 'age-coded', suggest: 'motivated' },
  { term: 'energetic', type: 'age-coded', suggest: 'enthusiastic' },
  { term: 'a digital native', type: 'age-coded', suggest: 'confident with digital tools' },
  { term: 'digital native', type: 'age-coded', suggest: 'digitally confident person' },
  { term: 'recent graduate', type: 'age-coded', suggest: 'early-career or experienced' },
  { term: 'below 30', type: 'age-coded', suggest: '(remove age limit)' },
  { term: 'native english speaker', type: 'exclusionary', suggest: 'fluent in English' },
  { term: 'must be able-bodied', type: 'exclusionary', suggest: 'able to perform the essential duties, with reasonable adjustments' },
  { term: 'culture fit', type: 'exclusionary', suggest: 'shares our values' },
];
export const checkAdvert = (text: string) => {
  const t = text.toLowerCase();
  const flags = BIAS_TERMS.filter((b) => t.includes(b.term) && !BIAS_TERMS.some((o) => o !== b && o.term.includes(b.term) && t.includes(o.term)));
  const keepCase = (match: string, rep: string) => (match[0] === match[0].toUpperCase() ? rep[0].toUpperCase() + rep.slice(1) : rep);
  const fixed = flags.reduce((s, f) => s.replace(new RegExp(f.term, 'gi'), (m) => keepCase(m, f.suggest)), text);
  return { flags, fixed, score: Math.max(0, 100 - flags.length * 12) };
};
