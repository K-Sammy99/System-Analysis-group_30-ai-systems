import churnJson from './churn_model.json';
import { predictLogistic, type LinearModel } from '../model';

// System 17 AI modules.

// ---------------------------------------------- 1. Form checker: coloured-marker pose detection on pixels
export const MARKERS = { shoulder: [255, 0, 0], hip: [0, 200, 83], knee: [41, 98, 255], ankle: [255, 214, 0] } as const;
type Joint = keyof typeof MARKERS;
const hex = (c: readonly number[]) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
export interface Pose { shinTilt: number; thighTilt: number; lean: number } // degrees
export const poseAt = (clip: Clip, f: number): Pose => {
  const phase = (Math.sin((f / clip.frames) * clip.reps * 2 * Math.PI - Math.PI / 2) + 1) / 2; // 0 standing → 1 bottom
  return { shinTilt: phase * clip.shin, thighTilt: phase * clip.thigh, lean: 8 + phase * clip.lean };
};
export interface Clip { id: string; label: string; frames: number; reps: number; shin: number; thigh: number; lean: number }
export const CLIPS: Clip[] = [
  { id: 'good', label: 'Good squat', frames: 36, reps: 3, shin: 32, thigh: 82, lean: 34 },
  { id: 'shallow', label: 'Shallow squat', frames: 36, reps: 3, shin: 22, thigh: 40, lean: 22 },
  { id: 'lean', label: 'Leaning forward', frames: 36, reps: 3, shin: 30, thigh: 80, lean: 62 },
];
const rad = (d: number) => (d * Math.PI) / 180;
export const frameSvg = (p: Pose) => {
  const A = { x: 70, y: 186 };
  const K = { x: A.x + 46 * Math.sin(rad(p.shinTilt)), y: A.y - 46 * Math.cos(rad(p.shinTilt)) };
  const H = { x: K.x - 46 * Math.sin(rad(p.thighTilt)), y: K.y - 46 * Math.cos(rad(p.thighTilt)) };
  const S = { x: H.x + 56 * Math.sin(rad(p.lean)), y: H.y - 56 * Math.cos(rad(p.lean)) };
  const head = { x: S.x + 12 * Math.sin(rad(p.lean)), y: S.y - 14 };
  const m = (pt: { x: number; y: number }, j: Joint) => `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.5" fill="${hex(MARKERS[j])}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200" width="160" height="200"><rect width="160" height="200" fill="#e9edf1"/><rect y="190" width="160" height="10" fill="#8b949c"/>
<line x1="${A.x - 10}" y1="190" x2="${A.x + 16}" y2="190" stroke="#333" stroke-width="5"/>
<polyline points="${A.x},${A.y} ${K.x},${K.y} ${H.x},${H.y} ${S.x},${S.y}" fill="none" stroke="#5b6470" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="${head.x}" cy="${head.y}" r="10" fill="#5b6470"/><line x1="${S.x}" y1="${S.y}" x2="${S.x + 18}" y2="${S.y + 22}" stroke="#5b6470" stroke-width="6" stroke-linecap="round"/>
${m(A, 'ankle')}${m(K, 'knee')}${m(H, 'hip')}${m(S, 'shoulder')}</svg>`;
};
export const detectJoints = (src: string): Promise<Record<Joint, { x: number; y: number }>> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 200;
    const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0); const d = ctx.getImageData(0, 0, 160, 200).data;
    const acc = Object.fromEntries(Object.keys(MARKERS).map((k) => [k, { x: 0, y: 0, n: 0 }])) as Record<Joint, { x: number; y: number; n: number }>;
    for (let i = 0; i < d.length; i += 4) {
      for (const [j, col] of Object.entries(MARKERS) as [Joint, readonly number[]][]) {
        if (Math.abs(d[i] - col[0]) + Math.abs(d[i + 1] - col[1]) + Math.abs(d[i + 2] - col[2]) < 60) { const p = i / 4; acc[j].x += p % 160; acc[j].y += Math.floor(p / 160); acc[j].n++; }
      }
    }
    if (Object.values(acc).some((a) => a.n < 5)) return reject(new Error('Joint markers not visible'));
    resolve(Object.fromEntries(Object.entries(acc).map(([k, a]) => [k, { x: a.x / a.n, y: a.y / a.n }])) as Record<Joint, { x: number; y: number }>);
  };
  img.onerror = () => reject(new Error('Frame unreadable'));
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
});
export const angles = (j: Record<Joint, { x: number; y: number }>) => {
  const v1 = { x: j.hip.x - j.knee.x, y: j.hip.y - j.knee.y }, v2 = { x: j.ankle.x - j.knee.x, y: j.ankle.y - j.knee.y };
  const knee = (Math.acos((v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y))) * 180) / Math.PI;
  const lean = (Math.atan2(Math.abs(j.shoulder.x - j.hip.x), j.hip.y - j.shoulder.y) * 180) / Math.PI;
  return { knee, lean };
};
export const DEPTH_OK = 100, LEAN_MAX = 50;
export const segmentReps = (series: { knee: number; lean: number }[]) => {
  const reps: { minKnee: number; maxLean: number; ok: boolean; issues: string[] }[] = [];
  let inRep = false, cur = { minKnee: 180, maxLean: 0 };
  series.forEach((s) => {
    if (!inRep && s.knee < 160) { inRep = true; cur = { minKnee: s.knee, maxLean: s.lean }; }
    else if (inRep) {
      cur.minKnee = Math.min(cur.minKnee, s.knee); cur.maxLean = Math.max(cur.maxLean, s.lean);
      if (s.knee >= 160) {
        inRep = false;
        const issues = [cur.minKnee >= DEPTH_OK && `shallow: knee only reached ${Math.round(cur.minKnee)}° (aim below ${DEPTH_OK}°)`, cur.maxLean > LEAN_MAX && `leaning forward ${Math.round(cur.maxLean)}° (keep under ${LEAN_MAX}°)`].filter(Boolean) as string[];
        reps.push({ ...cur, ok: issues.length === 0, issues });
      }
    }
  });
  return reps;
};
export const cue = (issues: string[]) => (issues.some((i) => i.startsWith('shallow')) ? 'Sit back and down until your thighs are at least level with your knees; lower the weight if needed.' : issues.some((i) => i.startsWith('leaning')) ? 'Keep your chest up and brace your core; try a slightly wider stance or heels on small plates.' : 'Good reps: keep the same depth and tempo.');

// ---------------------------------------------- 2. Adaptive planner (Rules)
export interface Exercise { name: string; sets: number; reps: number; load: number }
export const nextLoad = (e: Exercise, repsDone: number[], rpe: number) => {
  const all = repsDone.length >= e.sets && repsDone.every((r) => r >= e.reps);
  if (all && rpe <= 7) return { load: e.load + 2.5, why: 'all reps at RPE ≤ 7 → +2.5 kg' };
  if (!all || rpe >= 9) return { load: Math.max(0, Math.round((e.load * 0.95) / 2.5) * 2.5), why: !all ? 'missed reps → −5%' : 'RPE ≥ 9 → −5%' };
  return { load: e.load, why: 'RPE 8 → repeat load' };
};
export interface Profile { sex: 'male' | 'female'; age: number; heightCm: number; weightKg: number; activity: 1.375 | 1.55 | 1.725; goal: 'lose' | 'maintain' | 'gain' }
export const nutrition = (p: Profile) => {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const tdee = bmr * p.activity;
  const kcal = Math.round((p.goal === 'lose' ? Math.max(tdee - 400, bmr * 1.2) : p.goal === 'gain' ? tdee + 300 : tdee) / 10) * 10;
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein: Math.round(p.weightKg * 1.8) };
};
export const MEALS = [
  { name: 'Oats with milk, banana and groundnuts', kcal: 450, protein: 18 }, { name: 'Kenkey with grilled tilapia and pepper', kcal: 600, protein: 40 },
  { name: 'Jollof rice with grilled chicken and salad', kcal: 700, protein: 40 }, { name: 'Red red (beans) with plantain', kcal: 600, protein: 22 },
  { name: 'Kontomire stew with boiled yam and eggs', kcal: 550, protein: 25 }, { name: 'Light soup with fish and small fufu', kcal: 600, protein: 35 },
  { name: 'Waakye with egg and fish', kcal: 650, protein: 30 }, { name: 'Tom brown with milk', kcal: 350, protein: 12 },
];
export const mealPlan = (kcal: number) => {
  const order = [0, 1, 2, 3, 4, 5, 6, 7];
  const plan: typeof MEALS = []; let total = 0;
  for (const i of order) { if (total + MEALS[i].kcal <= kcal + 100 && plan.length < 4) { plan.push(MEALS[i]); total += MEALS[i].kcal; } }
  return { plan, kcal: total, protein: plan.reduce((t, m) => t + m.protein, 0) };
};

// ---------------------------------------------- 3. Churn predictor (Trained)
export const CHURN_MODEL = churnJson as LinearModel;
export interface MemberFeat { visits_last_30d: number; visit_change: number; tenure_months: number; has_trainer: number; classes_last_30d: number }
export const churnRisk = (m: MemberFeat) => predictLogistic(CHURN_MODEL, m as unknown as Record<string, number>);
export const churnDrivers = (m: MemberFeat) => [
  m.visits_last_30d <= 4 && `only ${m.visits_last_30d} visits in 30 days`, m.visit_change <= -3 && `${m.visit_change} visits vs previous month`,
  m.tenure_months < 3 && 'new member (< 3 months)', !m.has_trainer && 'no trainer', m.classes_last_30d === 0 && 'no classes',
].filter(Boolean) as string[];

// ---------------------------------------------- 4. Crowd forecaster (Rules)
export const HOURS = Array.from({ length: 18 }, (_, i) => i + 5); // 05:00–22:00
export const crowdForecast = (history: number[][][], weekday: number) => HOURS.map((h, i) => Math.round(history.reduce((t, wk) => t + wk[weekday][i], 0) / history.length));
export const quietTimes = (fc: number[], from = 6, to = 21, k = 3) => HOURS.map((h, i) => ({ h, v: fc[i] })).filter((x) => x.h >= from && x.h <= to).sort((a, b) => a.v - b.v).slice(0, k).sort((a, b) => a.h - b.h);

// ------------------------------------------------------------------ Fitness assessment (rules)
// Baseline tests a trainer records at induction. Bands are simplified, illustrative norms for adults
// (BMI and waist-to-height from WHO guidance; push-up and plank bands are coaching rules of thumb).
export interface AssessmentInput { sex: 'male' | 'female'; age: number; heightCm: number; weightKg: number; waistCm: number; restingHr: number; pushUps: number; plankSec: number; sitReachCm: number; parq: boolean }
export interface Assessment extends AssessmentInput { at: string; bmi: number; level: 'Beginner' | 'Intermediate' | 'Advanced'; points: number; lines: { test: string; value: string; rating: string; pts: number }[]; plan: Exercise[]; clearance: boolean }

const band = (v: number, cuts: [number, number, number]) => (v >= cuts[2] ? 3 : v >= cuts[1] ? 2 : v >= cuts[0] ? 1 : 0);
const RATING = ['Needs work', 'Fair', 'Good', 'Excellent'];

export const assessFitness = (a: AssessmentInput): Omit<Assessment, 'at'> => {
  const bmi = Math.round((a.weightKg / (a.heightCm / 100) ** 2) * 10) / 10;
  const bmiCat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Overweight' : 'Obesity range';
  const whtr = a.waistCm / a.heightCm;
  const older = a.age >= 40 ? 1 : 0;
  const push = band(a.pushUps, a.sex === 'male' ? [10 - 4 * older, 20 - 5 * older, 30 - 6 * older] : [5 - 2 * older, 12 - 3 * older, 20 - 4 * older]);
  const plank = band(a.plankSec, [30, 60, 120]);
  const flex = band(a.sitReachCm, a.sex === 'male' ? [15, 25, 32] : [20, 30, 36]);
  const hr = a.restingHr <= 60 ? 3 : a.restingHr <= 70 ? 2 : a.restingHr <= 80 ? 1 : 0;
  const points = push + plank + flex + hr;
  const level = points >= 9 ? 'Advanced' : points >= 5 ? 'Intermediate' : 'Beginner';
  const f = level === 'Advanced' ? 1 : level === 'Intermediate' ? 0.75 : 0.5;
  const kg = (pct: number) => Math.max(10, Math.round((a.weightKg * pct * f) / 2.5) * 2.5);
  const plan: Exercise[] = [
    { name: 'Goblet / back squat', sets: 3, reps: level === 'Beginner' ? 10 : 8, load: kg(0.6) },
    { name: 'Push-up / bench press', sets: 3, reps: level === 'Beginner' ? 8 : 8, load: kg(0.5) },
    { name: 'Dumbbell row', sets: 3, reps: 10, load: kg(0.25) },
    { name: 'Brisk walk / bike (minutes)', sets: 1, reps: level === 'Beginner' ? 20 : 30, load: 0 },
  ];
  return {
    ...a, bmi, level, points, plan, clearance: a.parq,
    lines: [
      { test: 'Body mass index', value: `${bmi} kg/m²`, rating: bmiCat, pts: 0 },
      { test: 'Waist-to-height ratio', value: whtr.toFixed(2), rating: whtr > 0.5 ? 'Above 0.5: raised health risk' : 'Below 0.5: healthy', pts: 0 },
      { test: 'Resting heart rate', value: `${a.restingHr} bpm`, rating: RATING[hr], pts: hr },
      { test: 'Push-ups (continuous)', value: `${a.pushUps}`, rating: RATING[push], pts: push },
      { test: 'Plank hold', value: `${a.plankSec} s`, rating: RATING[plank], pts: plank },
      { test: 'Sit-and-reach', value: `${a.sitReachCm} cm`, rating: RATING[flex], pts: flex },
    ],
  };
};
