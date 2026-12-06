import React from 'react';
import * as graphlib from 'dagre-d3-es/src/graphlib/index.js';
import { layout } from 'dagre-d3-es/src/dagre/index.js';
import type { SystemDefinition } from '../systems/types';
import { C, FONT, Plate, smoothPath, textWidth } from './common';

// Entity Relationship Diagram in crow's-foot notation. Each entity lists attributes with
// PK/FK badges and SQL types; relationship lines carry their name and cardinality symbols:
//   parent end: || (exactly one)   child end: |< (one or many) or o< (zero or many), 1:1 -> || / o|
// Columns produced by AI are tagged "AI".

const ROW_H = 20, HEAD_H = 30;

type Pt = { x: number; y: number };

/** Draws the cardinality symbol at point p, with `dir` pointing from the line into the entity. */
const EndSymbol = ({ p, prev, kind }: { p: Pt; prev: Pt; kind: 'one' | 'zero-one' | 'many' | 'zero-many' }) => {
  const dx = p.x - prev.x, dy = p.y - prev.y, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const at = (back: number, side: number) => ({ x: p.x - ux * back + nx * side, y: p.y - uy * back + ny * side });
  const bar = (back: number) => { const a = at(back, 7), b = at(back, -7); return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />; };
  const circle = (back: number) => { const c = at(back, 0); return <circle cx={c.x} cy={c.y} r="4.5" fill={C.bg} />; };
  const crow = () => {
    const tip = at(12, 0), l = at(0, 8), r = at(0, -8), m = at(0, 0);
    return <path d={`M${l.x},${l.y}L${tip.x},${tip.y}L${r.x},${r.y}M${m.x},${m.y}L${tip.x},${tip.y}`} fill="none" />;
  };
  return (
    <g stroke={C.ink} strokeWidth="1.4">
      {kind === 'one' && <>{bar(8)}{bar(14)}</>}
      {kind === 'zero-one' && <>{bar(8)}{circle(18)}</>}
      {kind === 'many' && <>{crow()}{bar(18)}</>}
      {kind === 'zero-many' && <>{crow()}{circle(21)}</>}
    </g>
  );
};

export const ErdDiagram = ({ def, title }: { def: SystemDefinition; title: string }) => {
  const g = new graphlib.Graph({ multigraph: true });
  g.setGraph({ rankdir: 'TB', nodesep: 36, ranksep: 64, marginx: 24, marginy: 24 });
  g.setDefaultEdgeLabel(() => ({}));
  const sizes: Record<string, { w: number; h: number }> = {};
  def.erd.entities.forEach((e) => {
    const w = Math.max(200, textWidth(e.name, 13, 700) + 40, ...e.attrs.map((a) => 64 + textWidth(a.name, 11.5) + textWidth(a.type, 10.5) + 30));
    const h = HEAD_H + e.attrs.length * ROW_H + 8;
    sizes[e.name] = { w, h };
    g.setNode(e.name, { width: w, height: h });
  });
  def.erd.relations.forEach((r, i) => {
    g.setEdge(r.parent, r.child, { label: `${r.label} (${r.card})`, width: textWidth(`${r.label} (${r.card})`, 10.5) + 10, height: 18, labelpos: 'c' }, `r${i}`);
  });
  layout(g);
  const gg = g.graph() as { width: number; height: number };
  const W = Math.ceil(gg.width), H = Math.ceil(gg.height) + 26;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <rect width={W} height={H} fill={C.bg} />
      {g.edges().map((e) => {
        const ed = g.edge(e) as { points: Pt[]; x: number; y: number; label: string };
        const rel = def.erd.relations[Number(e.name!.slice(1))];
        const pts = ed.points;
        const childKind = rel.card === '1:N' ? (rel.optional ? 'zero-many' : 'many') : rel.optional ? 'zero-one' : 'one';
        return (
          <g key={e.name}>
            <path d={smoothPath(pts)} fill="none" stroke={C.line} strokeWidth="1.3" />
            <EndSymbol p={pts[0]} prev={pts[1]} kind="one" />
            <EndSymbol p={pts[pts.length - 1]} prev={pts[pts.length - 2]} kind={childKind} />
            <Plate x={ed.x} y={ed.y} lines={[ed.label]} size={10.5} fill={C.ink} />
          </g>
        );
      })}
      {def.erd.entities.map((e) => {
        const n = g.node(e.name) as unknown as { x: number; y: number };
        const { w, h } = sizes[e.name];
        const x = n.x - w / 2, y = n.y - h / 2;
        return (
          <g key={e.name}>
            <rect x={x} y={y} width={w} height={h} rx="8" fill={C.box} stroke={C.boxStroke} strokeWidth="1.4" />
            <path d={`M${x} ${y + HEAD_H}V${y + 8}Q${x} ${y} ${x + 8} ${y}H${x + w - 8}Q${x + w} ${y} ${x + w} ${y + 8}V${y + HEAD_H}Z`} fill={C.band} />
            <text x={n.x} y={y + 20} textAnchor="middle" fontSize="13" fontWeight="800" fill={C.ink}>{e.name}</text>
            {e.attrs.map((a, i) => {
              const ry = y + HEAD_H + 4 + i * ROW_H + 14;
              return (
                <g key={a.name}>
                  {a.key && (
                    <>
                      <rect x={x + 8} y={ry - 11} width={a.key === 'PK,FK' ? 40 : 24} height="15" rx="3" fill={a.key.startsWith('PK') ? C.aiFill : 'none'} stroke={a.key.startsWith('PK') ? C.ai : C.line} />
                      <text x={x + 8 + (a.key === 'PK,FK' ? 20 : 12)} y={ry} textAnchor="middle" fontSize="9" fontWeight="800" fill={C.ink}>{a.key}</text>
                    </>
                  )}
                  <text x={x + 54} y={ry} fontSize="11.5" fontWeight={a.key?.startsWith('PK') ? 700 : 400} fill={C.ink} textDecoration={a.key?.startsWith('PK') ? 'underline' : undefined}>
                    {a.name}{a.nullable ? '?' : ''}
                  </text>
                  <text x={x + w - 10} y={ry} textAnchor="end" fontSize="10.5" fill={a.ai ? C.ai : C.muted} fontWeight={a.ai ? 700 : 400}>
                    {a.ai ? 'AI · ' : ''}{a.type}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      <g transform={`translate(24, ${H - 12})`} fontSize="11" fill={C.muted}>
        <text x="0" y="0">Crow’s foot: || exactly one · o| zero or one · |&lt; one or many · o&lt; zero or many · ? nullable column · AI = model output column</text>
      </g>
    </svg>
  );
};
