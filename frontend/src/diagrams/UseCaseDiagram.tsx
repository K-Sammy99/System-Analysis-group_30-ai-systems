import React from 'react';
import type { SystemDefinition } from '../systems/types';
import { ArrowDefs, C, FONT, MultiText, Plate, ellipseEdge, wrap } from './common';

// UML use-case diagram: actors on both sides, use cases in two columns inside the system
// boundary, associations as plain lines, «include»/«extend» as dashed open arrows.
// AI-powered use cases are filled teal.

const RX = 96, RY = 27, ROW = 72;

export const UseCaseDiagram = ({ def, title }: { def: SystemDefinition; title: string }) => {
  const { actors, cases, relations } = def.useCase;
  const side = (id: string) => actors.find((a) => a.id === id)?.side === 'left' ? -1 : 1;

  // 1. Column per case from its actors' sides; actor-less cases follow a related case;
  //    cases used by actors on both sides go to the shorter column.
  const col: Record<string, number> = {};
  const mixed = (c: { actors: string[] }) => c.actors.some((a) => side(a) < 0) && c.actors.some((a) => side(a) > 0);
  cases.forEach((c) => { if (c.actors.length && !mixed(c)) col[c.id] = side(c.actors[0]) < 0 ? 0 : 1; });
  for (let k = 0; k < 4; k++) cases.forEach((c) => {
    if (col[c.id] !== undefined || c.actors.length) return;
    const rel = relations.find((r) => (r.to === c.id && col[r.from] !== undefined) || (r.from === c.id && col[r.to] !== undefined));
    if (rel) col[c.id] = col[rel.to === c.id ? rel.from : rel.to];
  });
  const count = (k: number) => cases.filter((c) => col[c.id] === k).length;
  cases.forEach((c) => { if (col[c.id] === undefined) col[c.id] = count(0) <= count(1) ? 0 : 1; });

  // 2. Order: walk actors top to bottom; place each actor's cases followed by the cases they
  //    include/extend (or that extend them) in the same column, so related ovals sit together.
  const order: string[][] = [[], []];
  const placed = new Set<string>();
  const place = (id: string) => {
    if (placed.has(id)) return;
    placed.add(id); order[col[id]].push(id);
    relations.filter((r) => r.from === id || r.to === id).forEach((r) => {
      const other = r.from === id ? r.to : r.from;
      const oc = cases.find((x) => x.id === other);
      if (oc && col[other] === col[id] && (!oc.actors.length || oc.actors.every((a) => cases.find((x) => x.id === id)!.actors.includes(a)))) place(other);
    });
  };
  actors.forEach((a) => cases.filter((c) => c.actors.includes(a.id) && !mixed(c)).forEach((c) => place(c.id)));
  cases.filter((c) => !mixed(c)).forEach((c) => place(c.id));
  cases.filter(mixed).forEach((c) => place(c.id));
  const y: Record<string, number> = {};
  order.forEach((list) => list.forEach((id, i) => { y[id] = i; }));
  const ay: Record<string, number> = {};
  actors.forEach((a) => {
    const mine = cases.filter((c) => c.actors.includes(a.id) && !mixed(c));
    const use = mine.length ? mine : cases.filter((c) => c.actors.includes(a.id));
    ay[a.id] = use.length ? use.reduce((t, c) => t + y[c.id], 0) / use.length : 0;
  });

  const rows = Math.max(count(0), count(1));
  const W = 960, top = 70;
  const H = top + rows * ROW + 50;
  const bx = 170, bw = W - 340;
  const cx = [bx + bw * 0.27, bx + bw * 0.73];
  const pos = (id: string) => {
    const k = col[id];
    const n = count(k);
    const offset = ((rows - n) * ROW) / 2;
    return { x: cx[k] + (y[id] % 2 ? 14 : -14), y: top + 34 + offset + y[id] * ROW };
  };

  // Actor vertical positions: spread evenly per side, ordered by their mean case y.
  const actorPos: Record<string, { x: number; y: number }> = {};
  (['left', 'right'] as const).forEach((s) => {
    const list = actors.filter((a) => a.side === s).sort((a, b) => ay[a.id] - ay[b.id]);
    list.forEach((a, i) => {
      const mine = cases.filter((c) => c.actors.includes(a.id)).map((c) => pos(c.id).y);
      const ideal = mine.length ? mine.reduce((p, q) => p + q, 0) / mine.length : top + 80;
      const slot = top + 40 + ((H - top - 110) * (i + 0.5)) / list.length;
      actorPos[a.id] = { x: s === 'left' ? 70 : W - 70, y: Math.round((ideal + slot * 2) / 3) };
    });
    // keep spacing
    const sorted = list.map((a) => a.id).sort((a, b) => actorPos[a].y - actorPos[b].y);
    for (let i = 1; i < sorted.length; i++) {
      if (actorPos[sorted[i]].y - actorPos[sorted[i - 1]].y < 110) actorPos[sorted[i]].y = actorPos[sorted[i - 1]].y + 110;
    }
  });
  const maxActorY = Math.max(...Object.values(actorPos).map((p) => p.y));
  const height = Math.max(H, maxActorY + 70);

  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <ArrowDefs id="uc" />
      <rect x="0" y="0" width={W} height={height} fill={C.bg} />
      <rect x={bx} y={top - 30} width={bw} height={height - top} rx="14" fill="none" stroke={C.boxStroke} strokeWidth="1.5" />
      <text x={bx + 16} y={top - 8} fontSize="13" fontWeight="700" fill={C.muted}>System boundary · {title.replace(/ use-case diagram$/i, '')}</text>

      {/* associations */}
      <g stroke={C.line} strokeWidth="1.2">
        {cases.flatMap((c) => c.actors.map((a) => {
          const p = pos(c.id), ap = actorPos[a];
          const e = ellipseEdge(p.x, p.y, RX, RY, ap.x, ap.y - 10);
          const sx = ap.x + (ap.x < p.x ? 18 : -18);
          return <line key={`${a}-${c.id}`} x1={sx} y1={ap.y - 12} x2={e.x} y2={e.y} />;
        }))}
      </g>

      {/* include / extend */}
      <g>
        {relations.map((r) => {
          const a = pos(r.from), b = pos(r.to);
          const sameCol = col[r.from] === col[r.to];
          const gap = Math.abs(y[r.from] - y[r.to]);
          if (sameCol && gap > 1) {
            // skip over the ovals in between with an arc on the column's inner side
            const dir = col[r.from] === 0 ? 1 : -1;
            const sx = a.x + dir * RX * 0.92, ex = b.x + dir * RX * 0.92;
            const cx = Math.max(sx, ex) * (dir > 0 ? 1 : 0) + Math.min(sx, ex) * (dir < 0 ? 1 : 0) + dir * 46;
            const d = `M${sx},${a.y + 6} C${cx},${a.y + 6} ${cx},${b.y - 6} ${ex},${b.y - 6}`;
            return (
              <g key={`${r.from}-${r.to}`}>
                <path d={d} fill="none" stroke={C.line} strokeWidth="1.2" strokeDasharray="6 4" markerEnd="url(#uc-open)" />
                <Plate x={cx + dir * 22} y={(a.y + b.y) / 2} lines={[`«${r.kind}»`]} />
              </g>
            );
          }
          const s0 = ellipseEdge(a.x, a.y, RX, RY, b.x, b.y);
          const e0 = ellipseEdge(b.x, b.y, RX, RY, a.x, a.y);
          const mx = (s0.x + e0.x) / 2, my = (s0.y + e0.y) / 2;
          return (
            <g key={`${r.from}-${r.to}`}>
              <line x1={s0.x} y1={s0.y} x2={e0.x} y2={e0.y} stroke={C.line} strokeWidth="1.2" strokeDasharray="6 4" markerEnd="url(#uc-open)" />
              <Plate x={mx + (Math.abs(e0.x - s0.x) < 40 ? 46 : 0)} y={my} lines={[`«${r.kind}»`]} />
            </g>
          );
        })}
      </g>

      {/* use cases */}
      {cases.map((c) => {
        const p = pos(c.id);
        return (
          <g key={c.id}>
            <ellipse cx={p.x} cy={p.y} rx={RX} ry={RY} fill={c.ai ? C.aiFill : C.box} stroke={c.ai ? C.ai : C.boxStroke} strokeWidth={c.ai ? 1.8 : 1.2} />
            <MultiText x={p.x} y={p.y} lines={wrap(c.name, 22, 2)} size={12} weight={c.ai ? 650 : 500} />
          </g>
        );
      })}

      {/* actors */}
      {actors.map((a) => {
        const p = actorPos[a.id];
        if (a.system) {
          return (
            <g key={a.id}>
              <rect x={p.x - 52} y={p.y - 34} width="104" height="48" rx="6" fill={C.box} stroke={C.boxStroke} />
              <text x={p.x} y={p.y - 16} textAnchor="middle" fontSize="10" fill={C.muted}>«system»</text>
              <MultiText x={p.x} y={p.y + 0} lines={wrap(a.name, 16, 2)} size={11.5} weight={600} />
            </g>
          );
        }
        return (
          <g key={a.id} stroke={C.ink} strokeWidth="1.6" fill="none">
            <circle cx={p.x} cy={p.y - 40} r="9" />
            <line x1={p.x} y1={p.y - 31} x2={p.x} y2={p.y - 6} />
            <line x1={p.x - 15} y1={p.y - 22} x2={p.x + 15} y2={p.y - 22} />
            <line x1={p.x} y1={p.y - 6} x2={p.x - 12} y2={p.y + 12} />
            <line x1={p.x} y1={p.y - 6} x2={p.x + 12} y2={p.y + 12} />
            <g stroke="none"><MultiText x={p.x} y={p.y + 30} lines={wrap(a.name, 16, 2)} size={12} weight={650} /></g>
          </g>
        );
      })}

      {/* legend */}
      <g transform={`translate(${bx + bw - 200}, ${height - 22})`}>
        <ellipse cx="10" cy="0" rx="10" ry="6" fill={C.aiFill} stroke={C.ai} />
        <text x="26" y="4" fontSize="11" fill={C.muted}>AI-powered use case</text>
      </g>
    </svg>
  );
};
