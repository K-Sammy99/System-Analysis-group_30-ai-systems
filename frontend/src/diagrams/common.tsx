import React from 'react';

// Shared helpers for the generated SVG diagrams. Colours come from CSS variables
// (--dg-*) so diagrams follow the light/dark theme and the slide theme; on export,
// variables are resolved to concrete colours (see exportSvg in DiagramFrame).

export const C = {
  ink: 'var(--dg-ink)',
  muted: 'var(--dg-muted)',
  line: 'var(--dg-line)',
  box: 'var(--dg-box)',
  boxStroke: 'var(--dg-box-stroke)',
  ai: 'var(--dg-ai)',
  aiFill: 'var(--dg-ai-fill)',
  bg: 'var(--dg-bg)',
  band: 'var(--dg-band)',
};

export const FONT = "Inter, 'Segoe UI', Roboto, Arial, sans-serif";

/** Greedy word wrap by character budget (diagram fonts are ~0.56em per character). */
export const wrap = (text: string, maxChars: number, maxLines = 3): string[] => {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  words.forEach((w) => {
    if ((cur + ' ' + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  });
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/.{0,1}$/, '…');
    return kept;
  }
  return lines;
};

export const textWidth = (text: string, size = 12, weight = 400) => text.length * size * (weight >= 600 ? 0.6 : 0.56);

export const MultiText = ({ x, y, lines, size = 12, weight = 400, fill = C.ink, anchor = 'middle', lh = 1.25 }:
  { x: number; y: number; lines: string[]; size?: number; weight?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; lh?: number }) => {
  const start = y - ((lines.length - 1) * size * lh) / 2;
  return (
    <text x={x} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={fill} fontFamily={FONT}>
      {lines.map((l, i) => <tspan key={i} x={x} y={start + i * size * lh + size * 0.35}>{l}</tspan>)}
    </text>
  );
};

export const ArrowDefs = ({ id }: { id: string }) => (
  <defs>
    <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill={C.line} />
    </marker>
    <marker id={`${id}-arrow-ai`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill={C.ai} />
    </marker>
    <marker id={`${id}-open`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10" fill="none" stroke={C.line} strokeWidth="1.5" />
    </marker>
  </defs>
);

/** Label with a background plate so it stays readable over lines. */
export const Plate = ({ x, y, lines, size = 10.5, fill = C.muted }: { x: number; y: number; lines: string[]; size?: number; fill?: string }) => {
  const w = Math.max(...lines.map((l) => textWidth(l, size))) + 10;
  const h = lines.length * size * 1.25 + 6;
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="4" fill={C.bg} fillOpacity="0.92" />
      <MultiText x={x} y={y} lines={lines} size={size} fill={fill} />
    </g>
  );
};

/** Point on an ellipse boundary in the direction of (tx, ty). */
export const ellipseEdge = (cx: number, cy: number, rx: number, ry: number, tx: number, ty: number) => {
  const dx = tx - cx, dy = ty - cy;
  const t = 1 / Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
  return { x: cx + dx * t, y: cy + dy * t };
};

/** Point on a rectangle boundary (centre cx,cy, half sizes hw,hh) toward (tx, ty). */
export const rectEdge = (cx: number, cy: number, hw: number, hh: number, tx: number, ty: number) => {
  const dx = tx - cx, dy = ty - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const s = Math.min(dx !== 0 ? hw / Math.abs(dx) : Infinity, dy !== 0 ? hh / Math.abs(dy) : Infinity);
  return { x: cx + dx * s, y: cy + dy * s };
};

/** Polyline through points with rounded corners (for dagre edge points). */
export const smoothPath = (pts: { x: number; y: number }[]) => {
  if (pts.length < 2) return '';
  if (pts.length === 2) return `M${pts[0].x},${pts[0].y}L${pts[1].x},${pts[1].y}`;
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], n = pts[i + 1];
    const mx = (p.x + n.x) / 2, my = (p.y + n.y) / 2;
    d += ` Q${p.x},${p.y} ${i === pts.length - 2 ? n.x : mx},${i === pts.length - 2 ? n.y : my}`;
  }
  return d;
};
