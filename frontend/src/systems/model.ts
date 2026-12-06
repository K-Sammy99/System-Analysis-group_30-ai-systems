// Scores models exported by backend/app/ai_services (plain coefficients in original units).
// Returns the prediction plus each feature's contribution so the UI can explain results.

export interface LinearModel {
  name: string; algorithm: string; features: string[]; coefficients: Record<string, number>; intercept: number;
  residual_sd?: number; threshold?: number; unit?: string;
  training: { rows: number; test_rows: number; data: string };
  metrics: Record<string, number>;
}

const contributions = (m: LinearModel, x: Record<string, number>) =>
  m.features.map((f) => ({ feature: f, value: x[f], effect: m.coefficients[f] * x[f] }))
    .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));

export const predictLinear = (m: LinearModel, x: Record<string, number>) => {
  const parts = contributions(m, x);
  const y = m.intercept + parts.reduce((s, p) => s + p.effect, 0);
  const sd = m.residual_sd ?? 0;
  return { y, low: y - 1.28 * sd, high: y + 1.28 * sd, parts };
};

export const predictLogistic = (m: LinearModel, x: Record<string, number>) => {
  const parts = contributions(m, x);
  const z = m.intercept + parts.reduce((s, p) => s + p.effect, 0);
  return { p: 1 / (1 + Math.exp(-z)), parts };
};

export const modelCard = (m: LinearModel) => {
  const met = Object.entries(m.metrics).map(([k, v]) => `${k.toUpperCase()} ${k === 'accuracy' ? Math.round(v * 100) + '%' : v}`).join(' · ');
  return `${m.algorithm} · trained on ${m.training.rows.toLocaleString()} generated records · test ${met}`;
};

export const humanise = (feature: string) => feature.replace(/_/g, ' ').replace(/\bkm\b/, 'km').replace(/\bk\b/, '(thousands)');
