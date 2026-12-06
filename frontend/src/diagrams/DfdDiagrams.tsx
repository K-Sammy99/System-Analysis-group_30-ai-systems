import React from 'react';
import type { SystemDefinition } from '../systems/types';
import { ArrowDefs, C, FONT, MultiText, Plate, rectEdge, textWidth, wrap } from './common';

// ---------------------------------------------------------------------------
// DFD Level 0 (context diagram): one process "0", external entities around it,
// all inbound flows of an entity on one arrow and all outbound flows on another.
// ---------------------------------------------------------------------------
export const Dfd0Diagram = ({ def, title, systemName }: { def: SystemDefinition; title: string; systemName: string }) => {
  const W = 1000, H = 640, cx = W / 2, cy = H / 2, R = 92;
  const ents = def.dfd0.entities;
  const n = ents.length;
  const place = ents.map((e, i) => {
    const ang = -Math.PI / 2 + Math.PI / n + (2 * Math.PI * i) / n;
    return { e, x: cx + Math.cos(ang) * 375, y: cy + Math.sin(ang) * 232 };
  });
  const BW = 156, BH = 56;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <ArrowDefs id="d0" />
      <rect width={W} height={H} fill={C.bg} />
      {place.map(({ e, x, y }) => {
        const ins = def.dfd0.flows.filter((f) => f.from === e.id).map((f) => f.label);
        const outs = def.dfd0.flows.filter((f) => f.to === e.id).map((f) => f.label);
        const dx = cx - x, dy = cy - y, len = Math.hypot(dx, dy);
        const ux = dx / len, uy = dy / len, px = -uy, py = ux;
        const off = 11;
        const a = rectEdge(x, y, BW / 2 + 4, BH / 2 + 4, cx, cy);
        const b = { x: cx - ux * (R + 6), y: cy - uy * (R + 6) };
        const lineIn = { x1: a.x + px * off, y1: a.y + py * off, x2: b.x + px * off, y2: b.y + py * off };
        const lineOut = { x1: b.x - px * off, y1: b.y - py * off, x2: a.x - px * off, y2: a.y - py * off };
        const t = 0.5;
        const labIn = { x: a.x + (b.x - a.x) * t + px * (off + 26), y: a.y + (b.y - a.y) * t + py * (off + 26) };
        const labOut = { x: a.x + (b.x - a.x) * t - px * (off + 26), y: a.y + (b.y - a.y) * t - py * (off + 26) };
        return (
          <g key={e.id}>
            {ins.length > 0 && <line {...lineIn} stroke={C.line} strokeWidth="1.4" markerEnd="url(#d0-arrow)" />}
            {outs.length > 0 && <line {...lineOut} stroke={C.ai} strokeWidth="1.4" markerEnd="url(#d0-arrow-ai)" />}
            {ins.length > 0 && <Plate x={labIn.x} y={labIn.y} lines={ins.flatMap((l) => wrap(l, 26, 2))} size={10.5} fill={C.ink} />}
            {outs.length > 0 && <Plate x={labOut.x} y={labOut.y} lines={outs.flatMap((l) => wrap(l, 26, 2))} size={10.5} fill={C.ai} />}
            <rect x={x - BW / 2} y={y - BH / 2} width={BW} height={BH} rx="4" fill={C.box} stroke={C.boxStroke} strokeWidth="1.4" />
            <MultiText x={x} y={y} lines={wrap(e.name, 20, 2)} size={13} weight={650} />
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={R} fill={C.aiFill} stroke={C.ai} strokeWidth="2" />
      <line x1={cx - R + 12} y1={cy - 30} x2={cx + R - 12} y2={cy - 30} stroke={C.ai} strokeOpacity="0.6" />
      <text x={cx} y={cy - 42} textAnchor="middle" fontSize="15" fontWeight="800" fill={C.ink}>0</text>
      <MultiText x={cx} y={cy + 10} lines={wrap(systemName, 18, 3)} size={12.5} weight={650} />
      <g transform={`translate(24, ${H - 22})`} fontSize="11" fill={C.muted}>
        <line x1="0" y1="-4" x2="28" y2="-4" stroke={C.line} strokeWidth="1.4" markerEnd="url(#d0-arrow)" />
        <text x="36" y="0">data into the system</text>
        <line x1="170" y1="-4" x2="198" y2="-4" stroke={C.ai} strokeWidth="1.4" markerEnd="url(#d0-arrow-ai)" />
        <text x="206" y="0" fill={C.ai}>data out of the system</text>
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------------------
// DFD Level 1: three columns — external entities (left), numbered processes
// (centre, Gane–Sarson rounded boxes) and data stores (right). Parallel flows
// between the same pair are offset; process-to-process flows arc on the left
// of the process column. Every flow carries its label.
// ---------------------------------------------------------------------------
type P = { x: number; y: number };

export const Dfd1Diagram = ({ def, title }: { def: SystemDefinition; title: string }) => {
  const { processes, stores, flows } = def.dfd1;
  const ents = def.dfd0.entities;
  const W = 1180, colE = 120, colP = 660, colS = 1030;
  const rowGap = 132, top = 70;
  const PW = 168, PH = 72, EW = 150, EH = 48, SW = 210, SH = 34;
  const pY: Record<string, number> = {};
  processes.forEach((p, i) => { pY[p.id] = top + 40 + i * rowGap * Math.max(1, (ents.length - 1) / Math.max(1, processes.length - 1)) * 0.95; });
  const mean = (id: string, list: string[]) => {
    const linked = flows.filter((f) => (f.from === id && list.includes(f.to)) || (f.to === id && list.includes(f.from)))
      .map((f) => pY[f.from === id ? f.to : f.from]);
    return linked.length ? linked.reduce((a, b) => a + b, 0) / linked.length : 0;
  };
  const procIds = processes.map((p) => p.id);
  const spread = (ids: string[], height: number) => {
    const sorted = [...ids].sort((a, b) => mean(a, procIds) - mean(b, procIds));
    const out: Record<string, number> = {};
    const span = Math.max(...Object.values(pY)) - Math.min(...Object.values(pY));
    sorted.forEach((id, i) => { out[id] = top + 40 + (sorted.length === 1 ? span / 2 : (span * i) / (sorted.length - 1)); });
    // nudge toward the mean of linked processes while keeping order and spacing
    sorted.forEach((id, i) => { out[id] = (out[id] * 2 + mean(id, procIds)) / 3; if (i && out[id] - out[sorted[i - 1]] < height) out[id] = out[sorted[i - 1]] + height; });
    return out;
  };
  const eY = spread(ents.map((e) => e.id), EH + 44);
  const sY = spread(stores.map((s) => s.id), SH + 58);
  const H = Math.max(...Object.values(eY), ...Object.values(sY), ...Object.values(pY)) + 90;

  const node = (id: string): { c: P; hw: number; hh: number; kind: 'e' | 'p' | 's' } => {
    if (pY[id] !== undefined) return { c: { x: colP, y: pY[id] }, hw: PW / 2, hh: PH / 2, kind: 'p' };
    if (sY[id] !== undefined) return { c: { x: colS, y: sY[id] }, hw: SW / 2, hh: SH / 2, kind: 's' };
    return { c: { x: colE, y: eY[id] }, hw: EW / 2, hh: EH / 2, kind: 'e' };
  };

  // group parallel flows by unordered pair
  const pairKey = (f: { from: string; to: string }) => [f.from, f.to].sort().join('|');
  const groups: Record<string, number[]> = {};
  flows.forEach((f, i) => { (groups[pairKey(f)] ??= []).push(i); });
  const aiProc = new Set(processes.filter((p) => p.ai).map((p) => p.id));

  const edges = flows.map((f, i) => {
    const a = node(f.from), b = node(f.to);
    const grp = groups[pairKey(f)];
    const k = grp.indexOf(i), n = grp.length;
    const off = (k - (n - 1) / 2) * 16;
    const ai = aiProc.has(f.from) || aiProc.has(f.to);
    if (a.kind === 'p' && b.kind === 'p') {
      // arc to the left of the process column
      const y1 = a.c.y + off * 0.6, y2 = b.c.y + off * 0.6;
      const bulge = 70 + Math.abs(y2 - y1) * 0.25 + k * 26;
      const x0 = colP - PW / 2;
      const d = `M${x0},${y1} C${x0 - bulge},${y1} ${x0 - bulge},${y2} ${x0},${y2}`;
      return { d, label: { x: x0 - bulge * 0.75, y: (y1 + y2) / 2 }, ai, text: f.label };
    }
    const sp = rectEdge(a.c.x, a.c.y, a.hw, a.hh, b.c.x, b.c.y);
    const ep = rectEdge(b.c.x, b.c.y, b.hw, b.hh, a.c.x, a.c.y);
    const dx = ep.x - sp.x, dy = ep.y - sp.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const s2 = { x: sp.x + nx * off, y: sp.y + ny * off }, e2 = { x: ep.x + nx * off, y: ep.y + ny * off };
    // label near the outer end (entity or store), not the busy process side
    const outerIsStart = a.kind !== 'p';
    const t = outerIsStart ? 0.3 : 0.7;
    const lx = s2.x + (e2.x - s2.x) * t + nx * (n > 1 ? 0 : 0), ly = s2.y + (e2.y - s2.y) * t;
    return { d: `M${s2.x},${s2.y}L${e2.x},${e2.y}`, label: { x: lx, y: ly }, ai, text: f.label };
  });
  // de-overlap labels (simple vertical relaxation)
  const labels = edges.map((e) => ({ ...e.label, h: wrap(e.text, 24, 2).length * 13 + 6, w: Math.max(...wrap(e.text, 24, 2).map((l) => textWidth(l, 10.5))) + 10 }));
  for (let pass = 0; pass < 40; pass++) {
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
      const A = labels[i], B = labels[j];
      if (Math.abs(A.x - B.x) < (A.w + B.w) / 2 && Math.abs(A.y - B.y) < (A.h + B.h) / 2) {
        const push = ((A.h + B.h) / 2 - Math.abs(A.y - B.y)) / 2 + 1;
        if (A.y <= B.y) { A.y -= push; B.y += push; } else { A.y += push; B.y -= push; }
      }
    }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <ArrowDefs id="d1" />
      <rect width={W} height={H} fill={C.bg} />
      <g fontSize="11" fontWeight="700" fill={C.muted} letterSpacing="0.08em">
        <text x={colE} y={30} textAnchor="middle">EXTERNAL ENTITIES</text>
        <text x={colP} y={30} textAnchor="middle">PROCESSES</text>
        <text x={colS} y={30} textAnchor="middle">DATA STORES</text>
      </g>
      {edges.map((e, i) => <path key={i} d={e.d} fill="none" stroke={e.ai ? C.ai : C.line} strokeWidth="1.3" markerEnd={`url(#d1-${e.ai ? 'arrow-ai' : 'arrow'})`} />)}
      {edges.map((e, i) => <Plate key={i} x={labels[i].x} y={labels[i].y} lines={wrap(e.text, 24, 2)} size={10.5} fill={e.ai ? C.ai : C.ink} />)}
      {processes.map((p) => {
        const x = colP - PW / 2, y = pY[p.id] - PH / 2;
        return (
          <g key={p.id}>
            <rect x={x} y={y} width={PW} height={PH} rx="14" fill={p.ai ? C.aiFill : C.box} stroke={p.ai ? C.ai : C.boxStroke} strokeWidth={p.ai ? 2 : 1.4} />
            <line x1={x} y1={y + 24} x2={x + PW} y2={y + 24} stroke={p.ai ? C.ai : C.boxStroke} />
            <text x={colP} y={y + 17} textAnchor="middle" fontSize="12.5" fontWeight="800" fill={C.ink}>{p.id}</text>
            <MultiText x={colP} y={y + 24 + (PH - 24) / 2} lines={wrap(p.name, 20, 2)} size={12} weight={600} />
          </g>
        );
      })}
      {stores.map((st) => {
        const x = colS - SW / 2, y = sY[st.id] - SH / 2;
        return (
          <g key={st.id}>
            <path d={`M${x + SW} ${y}H${x}V${y + SH}H${x + SW}`} fill={C.box} stroke={C.boxStroke} strokeWidth="1.4" />
            <line x1={x + 40} y1={y} x2={x + 40} y2={y + SH} stroke={C.boxStroke} strokeWidth="1.4" />
            <text x={x + 20} y={y + SH / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="800" fill={C.ink}>{st.id}</text>
            <text x={x + 50} y={y + SH / 2 + 4} fontSize="12" fill={C.ink}>{st.name}</text>
          </g>
        );
      })}
      {ents.map((e) => (
        <g key={e.id}>
          <rect x={colE - EW / 2} y={eY[e.id] - EH / 2} width={EW} height={EH} rx="3" fill={C.box} stroke={C.boxStroke} strokeWidth="2" />
          <MultiText x={colE} y={eY[e.id]} lines={wrap(e.name, 18, 2)} size={12.5} weight={650} />
        </g>
      ))}
      <g transform={`translate(24, ${H - 16})`} fontSize="11" fill={C.muted}>
        <rect x="0" y="-11" width="22" height="14" rx="4" fill={C.aiFill} stroke={C.ai} />
        <text x="30" y="0">AI process and its flows</text>
        <rect x="190" y="-11" width="22" height="14" fill={C.box} stroke={C.boxStroke} strokeWidth="2" />
        <text x="220" y="0">external entity</text>
        <path d="M340 -11H318V3H340" fill="none" stroke={C.boxStroke} />
        <text x="348" y="0">data store</text>
      </g>
    </svg>
  );
};
