import gradeJson from './grade_model.json';
import { predictLinear, type LinearModel } from '../model';
import { tfidfSimilarity, tokens } from '../text';

// System 21 AI modules.

// ---------------------------------------------- 1. Course builder (syllabus parsing, Bloom classification, cloze questions)
export const BLOOM: { level: string; verbs: string[] }[] = [
  { level: 'Create', verbs: ['design', 'create', 'develop', 'construct', 'formulate', 'build', 'propose', 'plan'] },
  { level: 'Evaluate', verbs: ['evaluate', 'justify', 'assess', 'critique', 'recommend', 'judge', 'defend'] },
  { level: 'Analyse', verbs: ['analyse', 'analyze', 'compare', 'contrast', 'differentiate', 'distinguish', 'examine', 'normalise', 'normalize'] },
  { level: 'Apply', verbs: ['apply', 'draw', 'model', 'use', 'solve', 'calculate', 'demonstrate', 'prepare', 'produce', 'map'] },
  { level: 'Understand', verbs: ['explain', 'describe', 'summarise', 'summarize', 'discuss', 'interpret', 'classify', 'outline'] },
  { level: 'Remember', verbs: ['define', 'list', 'name', 'state', 'identify', 'recall', 'recognise', 'recognize'] },
];
export const bloomOf = (outcome: string) => {
  const ws = outcome.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/);
  for (const w of ws.slice(0, 8)) { const hit = BLOOM.find((b) => b.verbs.includes(w)); if (hit) return { level: hit.level, verb: w }; }
  return { level: 'Unclassified', verb: '' };
};
export interface Outline { modules: { title: string; lessons: string[]; outcomes: { text: string; level: string; verb: string }[] }[] }
export const parseSyllabus = (text: string): Outline => {
  const modules: Outline['modules'] = [];
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim(); if (!line) continue;
    const head = line.match(/^(?:#+\s*)?(?:week|module|unit|topic)\s*\d+\s*[:.–-]\s*(.+)$/i);
    if (head) { modules.push({ title: head[1].trim(), lessons: [], outcomes: [] }); continue; }
    if (!modules.length) continue;
    const m = modules[modules.length - 1];
    const lo = line.match(/^(?:lo\d*|outcome|by the end[^,]*,)\s*[:.-]?\s*(?:students? (?:will|should) be able to\s*)?(.+)$/i);
    if (lo) { const t = lo[1].replace(/^to\s+/i, ''); m.outcomes.push({ text: t, ...bloomOf(t) }); continue; }
    const bullet = line.match(/^[-*•]\s*(.+)$/);
    if (bullet) m.lessons.push(bullet[1].trim());
  }
  return { modules };
};
export const keyTerms = (text: string) => [...new Set([...text.matchAll(/\b(?:An?|The)\s+([a-z][a-z-]*(?:\s[a-z][a-z-]*){0,2})\s+(?:is|are)\s+(?:a|an|the)\b/gi)].map((m) => m[1].toLowerCase()))];
export interface Draft { stem: string; options: string[]; answer: number; source: string }
export const draftQuestions = (lessons: { title: string; body: string }[], max = 6): Draft[] => {
  const all = lessons.flatMap((l) => keyTerms(l.body));
  const out: Draft[] = [];
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const l of lessons) for (const sentence of l.body.split(/(?<=\.)\s+/)) {
    const m = sentence.match(/^(?:An?|The)\s+([a-z][a-z-]*(?:\s[a-z][a-z-]*){0,2})\s+(is|are)\s+(.+)$/i);
    if (!m || out.length >= max) continue;
    const term = m[1].toLowerCase();
    const distract = all.filter((t) => t !== term).sort(() => r() - 0.5).slice(0, 3);
    if (distract.length < 3) continue;
    const options = [term, ...distract].sort(() => r() - 0.5);
    out.push({ stem: `Which term matches: “______ ${m[2]} ${m[3].replace(/\.$/, '')}”?`, options, answer: options.indexOf(term), source: l.title });
  }
  return out;
};

// ---------------------------------------------- 2. Lesson-aware tutor (retrieval within the open lesson)
export type TutorMode = 'study' | 'assignment' | 'exam';
export const tutor = (question: string, lesson: { title: string; paragraphs: { heading: string; text: string }[] }, mode: TutorMode) => {
  if (mode === 'exam') return { kind: 'locked' as const, text: 'The tutor is locked while your exam is in progress. Good luck!' };
  if (tokens(question).length === 0) return { kind: 'none' as const, text: 'Please type a question about this lesson.' };
  const sim = tfidfSimilarity([question, ...lesson.paragraphs.map((p) => `${p.heading} ${p.text}`)]);
  const ranked = lesson.paragraphs.map((p, i) => ({ p, i, score: sim(0, i + 1) })).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (!best || best.score < 0.12) return { kind: 'none' as const, text: `I could not find this in “${lesson.title}”. Try rephrasing, check another lesson, or ask your lecturer in the forum.` };
  if (mode === 'assignment') return { kind: 'hint' as const, text: `Hint: re-read “${best.p.heading}” (paragraph ${best.i + 1}) and apply it to the assignment in your own words.`, source: best.p.heading, score: best.score };
  return { kind: 'answer' as const, text: best.p.text, source: best.p.heading, para: best.i + 1, score: best.score };
};

// ---------------------------------------------- 3. Automatic assessment (marking, item analysis, similarity)
export interface Item { id: string; stem: string; options: string[]; key: number }
export const markExam = (answers: (number | null)[], items: Item[]) => answers.reduce<number>((t, a, i) => t + (a === items[i].key ? 1 : 0), 0);
export const itemAnalysis = (responses: (number | null)[][], items: Item[]) => {
  const totals = responses.map((r) => markExam(r, items));
  const order = totals.map((t, i) => ({ t, i })).sort((a, b) => b.t - a.t);
  const k = Math.max(1, Math.round(responses.length * 0.27));
  const upper = order.slice(0, k).map((x) => x.i), lower = order.slice(-k).map((x) => x.i);
  return items.map((it, j) => {
    const correct = (idx: number[]) => idx.filter((s) => responses[s][j] === it.key).length / idx.length;
    const p = responses.filter((r) => r[j] === it.key).length / responses.length;
    const d = correct(upper) - correct(lower);
    const counts = it.options.map((_, o) => responses.filter((r) => r[j] === o).length);
    const unused = it.options.map((o, oi) => ({ o, oi })).filter((x) => x.oi !== it.key && counts[x.oi] === 0).map((x) => String.fromCharCode(65 + x.oi));
    const flags = [p > 0.9 && 'too easy', p < 0.25 && 'too hard', d < 0 && 'negative discrimination — check the key', d >= 0 && d < 0.2 && 'weak discrimination', unused.length > 0 && `option ${unused.join(', ')} chosen by nobody`].filter(Boolean) as string[];
    const strongest = counts.map((c, oi) => ({ c, oi })).filter((x) => x.oi !== it.key).sort((a, b) => b.c - a.c)[0];
    return { item: it, p, d, counts, flags, upperTopWrong: d < 0 ? String.fromCharCode(65 + strongest.oi) : null };
  });
};
export const shingles = (t: string, n = 5) => { const w = t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean); const s = new Set<string>(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' ')); return s; };
export const similarityPairs = (subs: { id: string; who: string; text: string }[], threshold = 0.5) => {
  const sim = tfidfSimilarity(subs.map((s) => s.text));
  const sh = subs.map((s) => shingles(s.text));
  const out: { a: typeof subs[number]; b: typeof subs[number]; cosine: number; shared: number; flag: boolean }[] = [];
  for (let i = 0; i < subs.length; i++) for (let j = i + 1; j < subs.length; j++) {
    const inter = [...sh[i]].filter((x) => sh[j].has(x)).length;
    const shared = inter / Math.max(1, Math.min(sh[i].size, sh[j].size));
    const cosine = sim(i, j);
    out.push({ a: subs[i], b: subs[j], cosine, shared, flag: cosine >= threshold || shared >= 0.3 });
  }
  return out.sort((x, y) => Math.max(y.cosine, y.shared) - Math.max(x.cosine, x.shared));
};

// ---------------------------------------------- 4. Grade forecast (Trained) and required exam score
export const GRADE_MODEL = gradeJson as LinearModel;
export interface Engagement { assignment_avg: number; quiz_avg: number; attendance_pct: number; lessons_completed_pct: number; late_submissions: number }
export const forecastMark = (e: Engagement) => { const r = predictLinear(GRADE_MODEL, e as unknown as Record<string, number>); const c = (x: number) => Math.min(100, Math.max(0, x)); return { mark: c(r.y), low: c(r.low), high: c(r.high), parts: r.parts }; };
// Typical Ghanaian university scale (illustrative): pass mark 50
export const gradeBand = (m: number) => (m >= 80 ? 'A' : m >= 75 ? 'B+' : m >= 70 ? 'B' : m >= 65 ? 'C+' : m >= 60 ? 'C' : m >= 55 ? 'D+' : m >= 50 ? 'D' : 'F');
export const COURSEWORK_WEIGHT = 0.4;
export const examNeeded = (coursework: number, target: number) => Math.max(0, (target - COURSEWORK_WEIGHT * coursework) / (1 - COURSEWORK_WEIGHT));
