import model from './noshow_model.json';

// System 01 AI modules. Each function is deterministic and explainable; the badge shown in the
// UI (Rules / Trained model) matches what actually runs here.

// ---------------------------------------------------------------- 1. Symptom triage (Rules)
export type Urgency = 'Emergency' | 'Urgent' | 'Routine';
export const CLINICS = ['General OPD', 'Paediatrics', 'Maternity', 'Medical (Internal Medicine)', 'Surgical', 'Emergency Unit'] as const;
export type Clinic = (typeof CLINICS)[number];

export interface Symptom { id: string; label: string; group: 'fever' | 'respiratory' | 'gi' | 'pain' | 'pregnancy' | 'skin' | 'neuro'; weight: number }
export const SYMPTOMS: Symptom[] = [
  { id: 'fever', label: 'Fever / feeling hot', group: 'fever', weight: 2 },
  { id: 'chills', label: 'Chills or shivering', group: 'fever', weight: 1 },
  { id: 'headache', label: 'Headache', group: 'neuro', weight: 1 },
  { id: 'bodypain', label: 'Body or joint pains', group: 'fever', weight: 1 },
  { id: 'cough', label: 'Cough', group: 'respiratory', weight: 1 },
  { id: 'sorethroat', label: 'Sore throat', group: 'respiratory', weight: 1 },
  { id: 'vomit', label: 'Vomiting', group: 'gi', weight: 2 },
  { id: 'diarrhoea', label: 'Diarrhoea', group: 'gi', weight: 2 },
  { id: 'abdpain', label: 'Abdominal pain', group: 'pain', weight: 2 },
  { id: 'rash', label: 'Skin rash or itching', group: 'skin', weight: 1 },
  { id: 'dizzy', label: 'Dizziness', group: 'neuro', weight: 2 },
  { id: 'pregnant', label: 'Pregnant, with a concern', group: 'pregnancy', weight: 2 },
];
export const RED_FLAGS = [
  { id: 'chest', label: 'Chest pain or tightness with difficulty breathing' },
  { id: 'unconscious', label: 'Fainting, confusion or convulsions (fits)' },
  { id: 'bleeding', label: 'Heavy bleeding that will not stop' },
  { id: 'breathing', label: 'Severe difficulty breathing or lips turning blue' },
  { id: 'pregbleed', label: 'Pregnant with bleeding or severe abdominal pain' },
];

export interface TriageInput { symptoms: string[]; redFlags: string[]; days: number; ageGroup: 'child' | 'adult' | 'elderly'; temperature?: number }
export interface TriageResult { urgency: Urgency; clinic: Clinic; score: number; rules: string[] }

export const triage = (inp: TriageInput): TriageResult => {
  const rules: string[] = [];
  if (inp.redFlags.length) {
    const names = inp.redFlags.map((f) => RED_FLAGS.find((r) => r.id === f)?.label.toLowerCase()).join('; ');
    rules.push(`Red flag present (${names}) → Emergency regardless of other answers`);
    return { urgency: 'Emergency', clinic: inp.redFlags.includes('pregbleed') ? 'Maternity' : 'Emergency Unit', score: 99, rules };
  }
  const chosen = SYMPTOMS.filter((s) => inp.symptoms.includes(s.id));
  let score = chosen.reduce((s, x) => s + x.weight, 0);
  if (chosen.length) rules.push(`Symptom weights: ${chosen.map((c) => `${c.label.split(' ')[0].toLowerCase()} +${c.weight}`).join(', ')} = ${score}`);
  if (inp.temperature && inp.temperature >= 39) { score += 3; rules.push(`Temperature ${inp.temperature}°C ≥ 39 → +3`); }
  else if (inp.temperature && inp.temperature >= 37.5) { score += 1; rules.push(`Temperature ${inp.temperature}°C ≥ 37.5 → +1`); }
  if (inp.ageGroup !== 'adult') { score += 2; rules.push(`${inp.ageGroup === 'child' ? 'Child under 5' : 'Adult over 65'} → +2 (higher-risk age group)`); }
  if (inp.days >= 7) { score += 1; rules.push(`Symptoms for ${inp.days} days (≥ 7) → +1`); }
  if (chosen.some((c) => c.id === 'vomit') && chosen.some((c) => c.id === 'diarrhoea')) { score += 2; rules.push('Vomiting with diarrhoea (dehydration risk) → +2'); }
  const urgency: Urgency = score >= 8 ? 'Urgent' : score >= 5 ? (inp.ageGroup === 'adult' ? 'Routine' : 'Urgent') : 'Routine';
  rules.push(`Score ${score}: ≥ 8 Urgent, 5–7 Urgent only for children/elderly, otherwise Routine → ${urgency}`);
  const groups = chosen.reduce<Record<string, number>>((m, c) => ({ ...m, [c.group]: (m[c.group] ?? 0) + c.weight }), {});
  const top = Object.entries(groups).sort((a, b) => b[1] - a[1])[0]?.[0];
  let clinic: Clinic = 'General OPD';
  if (inp.ageGroup === 'child') clinic = 'Paediatrics';
  else if (top === 'pregnancy') clinic = 'Maternity';
  else if (top === 'pain' && score >= 6) clinic = 'Surgical';
  else if ((top === 'neuro' || inp.ageGroup === 'elderly') && score >= 6) clinic = 'Medical (Internal Medicine)';
  rules.push(`Clinic: ${clinic}${inp.ageGroup === 'child' ? ' (all children)' : top ? ` (main symptom group: ${top})` : ''}`);
  return { urgency, clinic, score, rules };
};

// ------------------------------------------------------- 2. No-show predictor (Trained model)
export interface NoShowFeatures { lead_days: number; prior_no_shows: number; distance_km: number; sms_opt_in: number; specialist_clinic: number; rain_forecast: number }
export const NOSHOW_MODEL = model as {
  algorithm: string; coefficients: Record<keyof NoShowFeatures, number>; intercept: number; threshold: number;
  metrics: { accuracy: number; auc: number; precision: number; recall: number }; training: { rows: number; test_rows: number; no_show_rate: number };
};
export const noShow = (f: NoShowFeatures) => {
  const c = NOSHOW_MODEL.coefficients;
  const contributions = (Object.keys(c) as (keyof NoShowFeatures)[]).map((k) => ({ feature: k, value: f[k], effect: c[k] * f[k] }));
  const z = NOSHOW_MODEL.intercept + contributions.reduce((s, x) => s + x.effect, 0);
  const p = 1 / (1 + Math.exp(-z));
  const band = p >= 0.5 ? 'High' : p >= NOSHOW_MODEL.threshold ? 'Elevated' : p >= 0.2 ? 'Moderate' : 'Low';
  return { p, band, contributions: contributions.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect)), remind: p >= NOSHOW_MODEL.threshold };
};

// --------------------------------------------- 3. Drug demand forecaster (fitted Holt-Winters)
export interface Forecast { fitted: number[]; next: number; low: number; high: number; mape: number; params: { alpha: number; beta: number; gamma: number } }

const hw = (y: number[], m: number, a: number, b: number, g: number, horizon: number) => {
  const seasonAvg = y.slice(0, m).reduce((s, v) => s + v, 0) / m;
  let level = seasonAvg;
  let trend = (y.slice(m, 2 * m).reduce((s, v) => s + v, 0) / m - seasonAvg) / m;
  const season = y.slice(0, m).map((v) => v - seasonAvg);
  const fitted: number[] = [];
  for (let t = 0; t < y.length; t++) {
    const s = season[t % m];
    fitted.push(level + trend + s);
    const prevLevel = level;
    level = a * (y[t] - s) + (1 - a) * (level + trend);
    trend = b * (level - prevLevel) + (1 - b) * trend;
    season[t % m] = g * (y[t] - level) + (1 - g) * s;
  }
  const fc = Array.from({ length: horizon }, (_, h) => level + (h + 1) * trend + season[(y.length + h) % m]);
  return { fitted, fc };
};

/** Fits α, β, γ by grid search on one-step errors, then scores the last 3 months as a hold-out. */
export const forecastDemand = (history: number[]): Forecast => {
  const m = 12;
  const grid = [0.1, 0.2, 0.35, 0.5, 0.7];
  const fit = (series: number[]) => {
    let best = { sse: Infinity, a: 0.2, b: 0.1, g: 0.2 };
    grid.forEach((a) => [0.01, 0.05, 0.1, 0.2].forEach((b) => grid.forEach((g) => {
      const { fitted } = hw(series, m, a, b, g, 0);
      const sse = series.slice(m).reduce((s, v, i) => s + (v - fitted[i + m]) ** 2, 0);
      if (sse < best.sse) best = { sse, a, b, g };
    })));
    return best;
  };
  // hold-out: fit on all but last 3, forecast 3
  const train = history.slice(0, -3), test = history.slice(-3);
  const ph = fit(train);
  const hold = hw(train, m, ph.a, ph.b, ph.g, 3).fc;
  const mape = test.reduce((s, v, i) => s + Math.abs(v - hold[i]) / v, 0) / test.length;
  // final model on full history
  const p = fit(history);
  const { fitted, fc } = hw(history, m, p.a, p.b, p.g, 1);
  const resid = history.slice(m).map((v, i) => v - fitted[i + m]);
  const sd = Math.sqrt(resid.reduce((s, r) => s + r * r, 0) / Math.max(1, resid.length - 1));
  const next = Math.max(0, Math.round(fc[0]));
  return { fitted, next, low: Math.max(0, Math.round(fc[0] - 1.28 * sd)), high: Math.round(fc[0] + 1.28 * sd), mape, params: { alpha: p.a, beta: p.b, gamma: p.g } };
};

// --------------------------------------------- 4. Lab report explainer (Rules, LLM optional)
export interface LabTest { key: string; name: string; unit: string; low: number; high: number; lowFemale?: number; highFemale?: number; meaning: string; lowMeans: string; highMeans: string }
export const LAB_PANELS: Record<string, LabTest[]> = {
  'Full blood count': [
    { key: 'hb', name: 'Haemoglobin', unit: 'g/dL', low: 13, high: 17, lowFemale: 12, highFemale: 15.5, meaning: 'carries oxygen in your blood', lowMeans: 'may mean anaemia, which can cause tiredness', highMeans: 'can happen with dehydration or some lung and heart conditions' },
    { key: 'wbc', name: 'White blood cells', unit: '×10⁹/L', low: 4, high: 11, meaning: 'fight infection', lowMeans: 'can follow some viral infections or medicines', highMeans: 'often means your body is fighting an infection' },
    { key: 'plt', name: 'Platelets', unit: '×10⁹/L', low: 150, high: 400, meaning: 'help your blood clot', lowMeans: 'is common in malaria and some viral fevers and can raise bleeding risk', highMeans: 'can follow infection or inflammation' },
  ],
  'Blood sugar & kidney': [
    { key: 'fbs', name: 'Fasting blood sugar', unit: 'mmol/L', low: 3.9, high: 5.6, meaning: 'shows how your body controls sugar', lowMeans: 'means low blood sugar, which can cause shaking and weakness', highMeans: 'is above normal; values of 7.0 or more on two tests suggest diabetes' },
    { key: 'creat', name: 'Creatinine', unit: 'µmol/L', low: 60, high: 110, lowFemale: 45, highFemale: 90, meaning: 'shows how well your kidneys filter waste', lowMeans: 'is usually not a concern', highMeans: 'can mean the kidneys are under strain or you are dehydrated' },
  ],
};

export const explainLabs = (panel: string, values: Record<string, number>, sex: 'M' | 'F') => {
  const tests = LAB_PANELS[panel] ?? [];
  const lines = tests.map((t) => {
    const v = values[t.key];
    const lo = sex === 'F' && t.lowFemale !== undefined ? t.lowFemale : t.low;
    const hi = sex === 'F' && t.highFemale !== undefined ? t.highFemale : t.high;
    const status = v < lo ? 'low' : v > hi ? 'high' : 'normal';
    const text = status === 'normal'
      ? `Your ${t.name.toLowerCase()} (${v} ${t.unit}) is in the normal range (${lo}–${hi}). This test ${t.meaning}.`
      : `Your ${t.name.toLowerCase()} is ${status} at ${v} ${t.unit} (normal ${lo}–${hi}). This test ${t.meaning}; a ${status} result ${status === 'low' ? t.lowMeans : t.highMeans}.`;
    return { test: t.name, value: v, unit: t.unit, range: `${lo}–${hi}`, status, text };
  });
  const abnormal = lines.filter((l) => l.status !== 'normal').length;
  const summary = [
    abnormal ? `${abnormal} of ${lines.length} results are outside the normal range.` : `All ${lines.length} results are within the normal range.`,
    ...lines.map((l) => l.text),
    'Your doctor will explain what these results mean for you and whether any treatment is needed.',
  ].join(' ');
  return { lines, summary, abnormal };
};
