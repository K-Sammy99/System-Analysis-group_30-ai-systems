import React from 'react';
import type { SystemDefinition } from '../systems/types';
import { ArrowDefs, C, FONT, MultiText, textWidth, wrap } from './common';

// Four-layer architecture: users on top, then Presentation, Application/API, AI and Data
// layers as bands of component chips, with external services alongside.

export const ArchitectureDiagram = ({ def, title, roles }: { def: SystemDefinition; title: string; roles: string[] }) => {
  const W = 1000, left = 24, bandW = 760, extX = left + bandW + 30, extW = W - extX - 24;
  const layers: { name: string; items: string[]; ai?: boolean }[] = [
    { name: '1 · Presentation layer', items: def.architecture.presentation },
    { name: '2 · Application / API layer', items: def.architecture.application },
    { name: '3 · Artificial Intelligence layer', items: def.architecture.ai, ai: true },
    { name: '4 · Data & storage layer', items: def.architecture.data },
  ];
  // chip layout per band
  const chipRows = layers.map((l) => {
    const rows: { text: string[]; w: number }[][] = [[]];
    let used = 0;
    l.items.forEach((it) => {
      const lines = wrap(it, 34, 2);
      const w = Math.max(...lines.map((t) => textWidth(t, 12))) + 28;
      if (used + w > bandW - 32 && rows[rows.length - 1].length) { rows.push([]); used = 0; }
      rows[rows.length - 1].push({ text: lines, w });
      used += w + 10;
    });
    return rows;
  });
  const bandH = chipRows.map((r) => 44 + r.length * 46);
  const usersH = 64;
  let y = 16 + usersH + 26;
  const bandY = bandH.map((h) => { const v = y; y += h + 26; return v; });
  const H = y + 4;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <ArrowDefs id="ar" />
      <rect width={W} height={H} fill={C.bg} />
      <g>
        <rect x={left} y={16} width={bandW} height={usersH} rx="12" fill="none" stroke={C.boxStroke} strokeDasharray="5 4" />
        <text x={left + 16} y={38} fontSize="12" fontWeight="700" fill={C.muted}>USERS (web browser on phone or computer)</text>
        <text x={left + 16} y={62} fontSize="13.5" fontWeight="650" fill={C.ink}>{roles.join('  ·  ')}</text>
      </g>
      {layers.map((l, i) => (
        <g key={l.name}>
          <line x1={left + bandW / 2} y1={(i === 0 ? 16 + usersH : bandY[i - 1] + bandH[i - 1]) + 2} x2={left + bandW / 2} y2={bandY[i] - 4}
            stroke={C.line} strokeWidth="1.4" markerEnd="url(#ar-arrow)" markerStart="url(#ar-arrow)" />
          <rect x={left} y={bandY[i]} width={bandW} height={bandH[i]} rx="12" fill={l.ai ? C.aiFill : C.band} stroke={l.ai ? C.ai : C.boxStroke} strokeWidth={l.ai ? 2 : 1.2} />
          <text x={left + 16} y={bandY[i] + 26} fontSize="14" fontWeight="800" fill={C.ink}>{l.name}</text>
          {chipRows[i].map((row, ri) => {
            let cx = left + 16;
            return row.map((chip, ci) => {
              const x = cx; cx += chip.w + 10;
              const cy = bandY[i] + 40 + ri * 46;
              return (
                <g key={`${ri}-${ci}`}>
                  <rect x={x} y={cy} width={chip.w} height="36" rx="8" fill={C.box} stroke={l.ai ? C.ai : C.boxStroke} />
                  <MultiText x={x + chip.w / 2} y={cy + 18} lines={chip.text} size={12} weight={l.ai ? 650 : 500} />
                </g>
              );
            });
          })}
        </g>
      ))}
      <g>
        <rect x={extX} y={bandY[1]} width={extW} height={bandY[2] + bandH[2] - bandY[1]} rx="12" fill="none" stroke={C.boxStroke} strokeDasharray="5 4" />
        <text x={extX + extW / 2} y={bandY[1] + 26} textAnchor="middle" fontSize="12" fontWeight="700" fill={C.muted}>EXTERNAL SERVICES</text>
        {def.architecture.external.map((s, i) => (
          <g key={s}>
            <rect x={extX + 14} y={bandY[1] + 42 + i * 58} width={extW - 28} height="44" rx="8" fill={C.box} stroke={C.boxStroke} />
            <MultiText x={extX + extW / 2} y={bandY[1] + 64 + i * 58} lines={wrap(s, 20, 2)} size={12} weight={600} />
          </g>
        ))}
        <line x1={left + bandW + 2} y1={bandY[1] + bandH[1] / 2} x2={extX - 4} y2={bandY[1] + bandH[1] / 2} stroke={C.line} strokeWidth="1.4" markerEnd="url(#ar-arrow)" markerStart="url(#ar-arrow)" />
      </g>
    </svg>
  );
};

export const GanttChart = ({ def, title }: { def: SystemDefinition; title: string }) => {
  const W = 1000, labelW = 300, rowH = 34, top = 40;
  const weekW = (W - labelW - 24) / 12;
  const H = top + def.timeline.length * rowH + 16;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} fontFamily={FONT}>
      <title>{title}</title>
      <rect width={W} height={H} fill={C.bg} />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <rect x={labelW + i * weekW} y={top - 6} width={weekW} height={H - top} fill={i % 2 ? C.band : 'none'} opacity="0.5" />
          <text x={labelW + i * weekW + weekW / 2} y={top - 14} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={C.muted}>W{i + 1}</text>
        </g>
      ))}
      {def.timeline.map((t, i) => {
        const y = top + i * rowH;
        const x = labelW + (t.start - 1) * weekW + 3, w = (t.end - t.start + 1) * weekW - 6;
        const ai = /AI|model/i.test(t.name);
        return (
          <g key={t.name}>
            <text x={12} y={y + 21} fontSize="12.5" fontWeight="600" fill={C.ink}>{t.name}</text>
            <rect x={x} y={y + 7} width={w} height={rowH - 14} rx="6" fill={ai ? C.ai : 'var(--dg-bar)'} opacity="0.9" />
            <title>{`${t.name}: weeks ${t.start}–${t.end} · ${t.deliverable}`}</title>
          </g>
        );
      })}
    </svg>
  );
};
