import dropoutJson from './dropout_model.json';
import { predictLogistic, type LinearModel } from '../model';

// System 04 AI modules.

// ---------------------------------------------- 1. Adaptive quiz (IRT Rasch, EAP ability)
export interface Item { id: string; topic: string; stem: string; options: string[]; answer: number; b: number }
export const BANK: Item[] = [
  { id: 'q1', topic: 'ER modelling', b: -1.8, stem: 'In an ER diagram, what does a rectangle usually represent?', options: ['An attribute', 'An entity', 'A relationship', 'A key'], answer: 1 },
  { id: 'q2', topic: 'Keys', b: -1.2, stem: 'Which key uniquely identifies each row of a table?', options: ['Foreign key', 'Primary key', 'Composite attribute', 'Index'], answer: 1 },
  { id: 'q3', topic: 'SQL', b: -0.9, stem: 'Which SQL clause filters rows before grouping?', options: ['HAVING', 'ORDER BY', 'WHERE', 'GROUP BY'], answer: 2 },
  { id: 'q4', topic: 'Keys', b: -0.4, stem: 'A foreign key in ORDER that points to CUSTOMER enforces…', options: ['Entity integrity', 'Referential integrity', 'Domain integrity', 'Normalisation'], answer: 1 },
  { id: 'q5', topic: 'Normal forms', b: -0.1, stem: 'A table is in 1NF when…', options: ['It has no partial dependencies', 'All attribute values are atomic', 'It has no transitive dependencies', 'Every determinant is a key'], answer: 1 },
  { id: 'q6', topic: 'SQL', b: 0.3, stem: 'Which join returns all rows from the left table even without a match?', options: ['INNER JOIN', 'LEFT OUTER JOIN', 'CROSS JOIN', 'NATURAL JOIN'], answer: 1 },
  { id: 'q7', topic: 'Normal forms', b: 0.6, stem: '2NF removes which kind of dependency?', options: ['Transitive', 'Partial (on part of a composite key)', 'Multivalued', 'Join'], answer: 1 },
  { id: 'q8', topic: 'Normal forms', b: 1.0, stem: 'STUDENT(id, dept_id, dept_name): dept_name depends on dept_id. This violates…', options: ['1NF', '2NF', '3NF', 'Nothing'], answer: 2 },
  { id: 'q9', topic: 'SQL', b: 1.3, stem: 'SELECT dept, COUNT(*) FROM staff GROUP BY dept HAVING COUNT(*) > 5 returns…', options: ['All departments', 'Departments with more than 5 staff', 'Staff in 5 departments', 'An error'], answer: 1 },
  { id: 'q10', topic: 'Normal forms', b: 1.7, stem: 'A relation in 3NF but not BCNF must have…', options: ['A non-key determinant of a key attribute', 'A repeating group', 'A partial dependency', 'No candidate keys'], answer: 0 },
  { id: 'q11', topic: 'Transactions', b: 0.9, stem: 'The “I” in ACID stands for…', options: ['Integrity', 'Isolation', 'Indexing', 'Inheritance'], answer: 1 },
  { id: 'q12', topic: 'Transactions', b: 2.0, stem: 'A dirty read occurs when a transaction reads…', options: ['A deleted row', 'Uncommitted data from another transaction', 'An index page', 'A locked table'], answer: 1 },
];
const GRID = Array.from({ length: 61 }, (_, i) => -3 + i * 0.1);
const p = (theta: number, b: number) => 1 / (1 + Math.exp(-(theta - b)));
export const estimateAbility = (responses: { b: number; correct: boolean }[]) => {
  const post = GRID.map((t) => {
    const prior = Math.exp(-(t * t) / 2);
    return prior * responses.reduce((l, r) => l * (r.correct ? p(t, r.b) : 1 - p(t, r.b)), 1);
  });
  const z = post.reduce((a, b) => a + b, 0);
  const theta = GRID.reduce((s, t, i) => s + t * post[i], 0) / z;
  const se = Math.sqrt(GRID.reduce((s, t, i) => s + (t - theta) ** 2 * post[i], 0) / z);
  return { theta, se, mastery: p(theta, 0) };
};
export const nextItem = (theta: number, asked: string[]) =>
  BANK.filter((q) => !asked.includes(q.id)).sort((a, b) => Math.abs(a.b - theta) - Math.abs(b.b - theta))[0];

// ---------------------------------------------- 2. Tutor (TF-IDF retrieval)
export interface Passage { id: string; slide: number; title: string; text: string }
const STOP = new Set('a an the of to in is are be and or for on with as by that this it its from at which what when how why do does can i you we they there their than then so if not no into also each any all one'.split(' '));
export const tokens = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.replace(/(ies)$/, 'y').replace(/(s)$/, ''));
export const buildIndex = (passages: Passage[]) => {
  const docs = passages.map((p) => tokens(p.title + ' ' + p.text));
  const df: Record<string, number> = {};
  docs.forEach((d) => new Set(d).forEach((w) => { df[w] = (df[w] ?? 0) + 1; }));
  const idf = (w: string) => Math.log((1 + docs.length) / (1 + (df[w] ?? 0))) + 1;
  const vec = (ws: string[]) => { const v: Record<string, number> = {}; ws.forEach((w) => { v[w] = (v[w] ?? 0) + 1; }); Object.keys(v).forEach((w) => { v[w] *= idf(w); }); return v; };
  const norm = (v: Record<string, number>) => Math.sqrt(Object.values(v).reduce((s, x) => s + x * x, 0)) || 1;
  const vecs = docs.map(vec);
  return (q: string) => {
    const qv = vec(tokens(q));
    return passages.map((p, i) => ({ p, score: Object.keys(qv).reduce((s, w) => s + qv[w] * (vecs[i][w] ?? 0), 0) / (norm(qv) * norm(vecs[i])) }))
      .sort((a, b) => b.score - a.score);
  };
};

// ---------------------------------------------- 3. Dropout risk (Trained model)
export const DROPOUT_MODEL = dropoutJson as LinearModel;
export const dropoutRisk = (x: { attendance_rate: number; active_days_30: number; average_score: number; score_trend: number; late_submissions: number }) => predictLogistic(DROPOUT_MODEL, x);

// ---------------------------------------------- 4. Short-answer marking (Rules)
export const SHORT_Q = {
  question: 'Explain why a table that is in 2NF may still not be in 3NF. Use an example.',
  model: 'A table in 2NF has no partial dependencies on part of the primary key, but it can still contain a transitive dependency: a non-key attribute depends on another non-key attribute rather than directly on the key. For example in STUDENT(student_id, dept_id, dept_name), dept_name depends on dept_id, which depends on student_id. 3NF removes this by moving dept_name to a DEPARTMENT table.',
  rubric: [
    { concept: 'States 2NF removes partial dependencies', marks: 2, any: ['partial'] },
    { concept: 'Names a transitive dependency', marks: 3, any: ['transitive', 'transitively'] },
    { concept: 'Non-key attribute depends on another non-key attribute', marks: 2, any: ['non-key', 'non key', 'nonkey', 'another attribute', 'other attribute'] },
    { concept: 'Refers to the primary / candidate key', marks: 1, any: ['primary key', 'candidate key', 'the key'] },
    { concept: 'Gives a valid example or decomposition', marks: 2, any: ['example', 'e.g', 'for instance', 'department', 'dept', 'decompos', 'split', 'separate table'] },
  ],
};
export const markAnswer = (answer: string) => {
  const a = answer.toLowerCase();
  const hits = SHORT_Q.rubric.map((r) => ({ ...r, found: r.any.some((k) => a.includes(k)) }));
  const rubricMarks = hits.reduce((s, h) => s + (h.found ? h.marks : 0), 0);
  // similarity to the model answer (TF-IDF over the two texts + rubric vocabulary)
  const search = buildIndex([{ id: 'm', slide: 0, title: '', text: SHORT_Q.model }, { id: 'x', slide: 0, title: '', text: 'unrelated filler text about networks and hardware' }]);
  const sim = Math.max(0, search(answer).find((r) => r.p.id === 'm')?.score ?? 0);
  const words = a.split(/\s+/).filter(Boolean).length;
  const suggested = words < 8 ? Math.min(rubricMarks, 2) : rubricMarks;
  const feedback = hits.filter((h) => !h.found).map((h) => `Missing: ${h.concept.toLowerCase()}`);
  return { suggested, outOf: 10, hits, similarity: sim, feedback: feedback.length ? feedback : ['All rubric concepts present.'], tooShort: words < 8 };
};
