import React from 'react';

// Lightweight SVG charts (no chart library): bars and a history + forecast line.
// Theme-aware through CSS variables; lines animate in unless reduced motion is on.

export const BarChart = ({ data, height = 200, unit = '', label }: { data: { label: string; value: number; color?: string }[]; height?: number; unit?: string; label: string }) => {
  const W = 520, H = height, pad = { l: 36, r: 12, t: 14, b: 34 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const bw = (W - pad.l - pad.r) / data.length;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={label}>
      {Array.from({ length: top / step + 1 }, (_, i) => i * step).map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="chart__grid" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="chart__tick">{t}</text>
        </g>
      ))}
      {data.map((d, i) => (
        <g key={d.label} className="chart__bar" style={{ ['--i' as string]: i }}>
          <rect x={pad.l + i * bw + bw * 0.18} y={y(d.value)} width={bw * 0.64} height={Math.max(0, y(0) - y(d.value))} rx="4" fill={d.color ?? 'var(--primary)'}>
            <title>{`${d.label}: ${d.value}${unit}`}</title>
          </rect>
          <text x={pad.l + i * bw + bw / 2} y={y(d.value) - 5} textAnchor="middle" className="chart__value">{d.value}</text>
          <text x={pad.l + i * bw + bw / 2} y={H - 12} textAnchor="middle" className="chart__tick">{d.label}</text>
        </g>
      ))}
    </svg>
  );
};

const niceStep = (max: number) => {
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
};

export const ForecastChart = ({ history, fitted, labels, forecast, label }:
  { history: number[]; fitted: number[]; labels: string[]; forecast: { label: string; value: number; low: number; high: number }; label: string }) => {
  const W = 640, H = 240, pad = { l: 44, r: 20, t: 16, b: 34 };
  const n = history.length + 1;
  const max = Math.max(...history, forecast.high, ...fitted) * 1.08;
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => pad.l + ((W - pad.l - pad.r) * i) / (n - 1);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const path = (vals: number[], from = 0) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i + from).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const fx = x(n - 1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={label}>
      {Array.from({ length: top / step + 1 }, (_, i) => i * step).map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="chart__grid" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="chart__tick">{t}</text>
        </g>
      ))}
      {labels.map((l, i) => (i % 3 === 0 || i === labels.length - 1) && (
        <text key={i} x={x(i)} y={H - 12} textAnchor="middle" className="chart__tick">{l}</text>
      ))}
      <text x={fx} y={H - 12} textAnchor="middle" className="chart__tick chart__tick--strong">{forecast.label}</text>
      <path d={path(fitted.slice(12), 12)} className="chart__fitted" />
      <path d={path(history)} className="chart__line" pathLength={1} />
      <line x1={x(n - 2)} y1={y(history[history.length - 1])} x2={fx} y2={y(forecast.value)} className="chart__fc-link" />
      <line x1={fx} x2={fx} y1={y(forecast.low)} y2={y(forecast.high)} className="chart__whisker" />
      <line x1={fx - 6} x2={fx + 6} y1={y(forecast.low)} y2={y(forecast.low)} className="chart__whisker" />
      <line x1={fx - 6} x2={fx + 6} y1={y(forecast.high)} y2={y(forecast.high)} className="chart__whisker" />
      <circle cx={fx} cy={y(forecast.value)} r="5.5" className="chart__fc-point"><title>{`Forecast ${forecast.value} (${forecast.low}–${forecast.high})`}</title></circle>
      <text x={fx - 10} y={y(forecast.high) - 8} textAnchor="end" className="chart__value">{forecast.value}</text>
    </svg>
  );
};

export const Meter = ({ value, label, tone }: { value: number; label: string; tone: string }) => (
  <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-label={label}>
    <div className="meter__fill" style={{ width: `${Math.round(value * 100)}%`, background: tone }} />
  </div>
);
