import React from 'react';
import { systemLabel, type SystemSummary } from '../data/systems';
import { SCREENSHOTS } from '../data/images';
import type { SystemDefinition } from '../systems/types';
import { svgToPng } from '../diagrams/DiagramFrame';
import { UseCaseDiagram } from '../diagrams/UseCaseDiagram';
import { Dfd0Diagram, Dfd1Diagram } from '../diagrams/DfdDiagrams';
import { ErdDiagram } from '../diagrams/ErdDiagram';
import { ArchitectureDiagram, GanttChart } from '../diagrams/ArchitectureDiagram';
import { AI_BADGE } from '../components/demo';
import { SystemScene } from '../components/SystemScene';

// PowerPoint export (pptxgenjs, loaded only when used). Text stays editable in PowerPoint;
// diagrams are rendered to high-resolution PNG images. Speaker notes are included.

const NAVY = '0B1026', CARD = '151E48', INK = 'EEF0FF', MUTED = 'A7AED3', TEAL = '1FD1C1', INDIGO = '6C63FF';
const FONT = 'Calibri';

const renderDiagramPng = async (el: React.ReactElement) => {
  const mod = (await import('react-dom/server')) as unknown as { renderToStaticMarkup?: (e: React.ReactElement) => string; default?: { renderToStaticMarkup: (e: React.ReactElement) => string } };
  const renderToStaticMarkup = mod.renderToStaticMarkup ?? mod.default!.renderToStaticMarkup;
  const host = document.createElement('div');
  host.setAttribute('data-theme', 'dark');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1200px;';
  host.innerHTML = renderToStaticMarkup(el);
  document.body.appendChild(host);
  try {
    const svg = host.querySelector('svg') as SVGSVGElement;
    return await svgToPng(svg, 2);
  } finally { host.remove(); }
};

/** Loads a screenshot and returns the top-left half (at the given aspect ratio) as a PNG data URL;
 *  PowerPoint does not read WebP, and the full-width view is too small to read on a third of a slide. */
const cropToPng = (src: string, aspect: number) => new Promise<string>((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const w = Math.round(img.naturalWidth / 2), h = Math.round(w / aspect);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); if (!g) { reject(new Error('No canvas')); return; }
    g.drawImage(img, 0, 0, w, h, 0, 0, w, h);
    resolve(c.toDataURL('image/png'));
  };
  img.onerror = () => reject(new Error(`Could not load ${src}`));
  img.src = src;
});

export const exportPptx = async (s: SystemSummary, d: SystemDefinition, onProgress?: (msg: string) => void) => {
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.33 × 7.5 in
  pptx.title = `${s.name} – Group 30`;
  pptx.company = 'Group 30';
  const accent = s.accent.replace('#', '').toUpperCase();

  const base = (n: number, kicker: string, title: string) => {
    const sl = pptx.addSlide();
    sl.background = { color: NAVY };
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.08, fill: { color: accent } });
    sl.addText(kicker.toUpperCase(), { x: 0.5, y: 0.3, w: 12, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: TEAL, charSpacing: 2 });
    sl.addText(title, { x: 0.5, y: 0.6, w: 12.3, h: 0.7, fontFace: FONT, fontSize: 28, bold: true, color: INK });
    sl.addText(`Group 30 · ${s.short} · System Analysis & Design`, { x: 0.5, y: 7.05, w: 9, h: 0.3, fontFace: FONT, fontSize: 9, color: MUTED });
    sl.addText(`${n} / 13`, { x: 11.8, y: 7.05, w: 1, h: 0.3, fontFace: FONT, fontSize: 9, color: MUTED, align: 'right' });
    sl.addNotes(d.speakerNotes[n - 1] ?? '');
    return sl;
  };
  const card = (sl: ReturnType<typeof base>, x: number, y: number, w: number, h: number, title: string, lines: string[], color = INK, size = 12) => {
    sl.addShape(pptx.ShapeType.roundRect, { x, y, w, h, fill: { color: CARD }, line: { color: '2A3570', width: 1 }, rectRadius: 0.08 });
    sl.addText(title, { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: 0.35, fontFace: FONT, fontSize: 14, bold: true, color });
    sl.addText(lines.map((t) => ({ text: t, options: { bullet: { indent: 12 }, breakLine: true } })), { x: x + 0.15, y: y + 0.5, w: w - 0.3, h: h - 0.6, fontFace: FONT, fontSize: size, color: INK, valign: 'top', paraSpaceAfter: 4 });
  };
  const diagramSlide = async (n: number, kicker: string, title: string, el: React.ReactElement) => {
    onProgress?.(`Rendering slide ${n} diagram…`);
    const sl = base(n, kicker, title);
    const png = await renderDiagramPng(el);
    const maxW = 12.3, maxH = 5.5;
    const ratio = png.width / png.height;
    const w = Math.min(maxW, maxH * ratio), h = w / ratio;
    sl.addImage({ data: png.data, x: (13.33 - w) / 2, y: 1.4 + (maxH - h) / 2, w, h });
  };

  // 1 Title
  onProgress?.('Building slides…');
  const t = pptx.addSlide();
  t.background = { color: NAVY };
  t.addShape(pptx.ShapeType.rect, { x: 8.6, y: 0, w: 4.73, h: 7.5, fill: { color: accent, transparency: 70 } });
  t.addText('GROUP 30 · SYSTEM ANALYSIS & DESIGN · LEVEL 200 COMPUTER SCIENCE', { x: 0.6, y: 1.0, w: 8, h: 0.4, fontFace: FONT, fontSize: 12, bold: true, color: TEAL });
  t.addText(s.name, { x: 0.6, y: 1.5, w: 7.8, h: 2.2, fontFace: FONT, fontSize: 40, bold: true, color: INK, valign: 'top' });
  t.addText(s.tagline, { x: 0.6, y: 3.8, w: 7.8, h: 0.8, fontFace: FONT, fontSize: 18, color: MUTED });
  t.addText(d.aiModules.map((m) => m.name).join('   ·   '), { x: 0.6, y: 4.9, w: 7.8, h: 0.8, fontFace: FONT, fontSize: 13, color: INK });
  t.addText('Presented by Group 30', { x: 0.6, y: 6.3, w: 6, h: 0.4, fontFace: FONT, fontSize: 14, color: MUTED });
  // The system's scene illustration (as on the website's title slide), then its number.
  const scene = await renderDiagramPng(React.createElement(SystemScene, { slug: s.slug, accent: s.accent, id: `pptx-${s.num}` })).catch(() => null);
  if (scene) t.addImage({ data: scene.data, x: 8.75, y: 2.1, w: 4.45, h: 4.45 * (scene.height / scene.width) });
  t.addText(s.num === '00' ? 'Option 1' : `System ${s.num}`, { x: 8.75, y: 5.0, w: 4.45, h: 0.6, fontFace: FONT, fontSize: 22, bold: true, color: INK, align: 'center' });
  t.addNotes(d.speakerNotes[0]);

  // 2 Problem & objectives
  let sl = base(2, 'Why this system?', 'Problem statement and objectives');
  card(sl, 0.5, 1.5, 6.05, 5.3, 'The problem', d.problems, 'F27A8C', 13);
  card(sl, 6.78, 1.5, 6.05, 5.3, 'Objectives', d.objectives.slice(0, 5), TEAL, 13);
  // 3 Scope & stakeholders
  sl = base(3, 'Who uses it and what is included', 'Scope and stakeholders');
  const k = d.stakeholders.length, cw = (12.33 - (k - 1) * 0.2) / k;
  d.stakeholders.forEach((st, i) => card(sl, 0.5 + i * (cw + 0.2), 1.45, cw, 2.6, st.role, st.duties, INK, 11));
  card(sl, 0.5, 4.2, 6.05, 2.7, 'In scope', d.scope.inScope, TEAL, 11);
  card(sl, 6.78, 4.2, 6.05, 2.7, 'Out of scope (future work)', d.scope.outOfScope, MUTED, 11);
  // 4 Requirements
  sl = base(4, 'What it must do, and how well', 'Functional and non-functional requirements');
  card(sl, 0.5, 1.45, 7.4, 5.45, 'Functional requirements', d.functional.map((r) => `${r.id}${r.ai ? ' (AI)' : ''}: ${r.text}`), INK, 10.5);
  card(sl, 8.1, 1.45, 4.73, 5.45, 'Non-functional requirements', d.nonFunctional.map((n) => `${n.category}: ${n.text}`), TEAL, 10);
  // 5 AI
  sl = base(5, 'Where AI adds value', 'Four core artificial intelligence features');
  d.aiModules.forEach((m, i) => {
    const x = 0.5 + (i % 2) * 6.28, y = 1.45 + Math.floor(i / 2) * 2.75;
    card(sl, x, y, 6.05, 2.6, `${i + 1}. ${m.name}  ·  ${AI_BADGE[m.implementation].label}`, [m.technique, `Solves: ${m.problem}`, `Output: ${m.output}`], TEAL, 11.5);
  });
  // 6–10 diagrams
  const roles = d.stakeholders.map((x) => x.role);
  await diagramSlide(6, 'Actors and functions (teal = AI-powered)', 'Use-case diagram', React.createElement(UseCaseDiagram, { def: d, title: `${s.short} use-case diagram` }));
  await diagramSlide(7, 'The whole system as one process', 'Data Flow Diagram – Level 0 (context)', React.createElement(Dfd0Diagram, { def: d, title: 'DFD 0', systemName: s.short }));
  await diagramSlide(8, 'Processes, data stores and flows', 'Data Flow Diagram – Level 1', React.createElement(Dfd1Diagram, { def: d, title: 'DFD 1' }));
  await diagramSlide(9, 'Database design (PK = primary key, FK = foreign key)', 'Entity Relationship Diagram', React.createElement(ErdDiagram, { def: d, title: 'ERD' }));
  await diagramSlide(10, 'Each layer has one responsibility', 'Four-layer system architecture', React.createElement(ArchitectureDiagram, { def: d, roles, title: 'Architecture' }));
  // 11 UI
  sl = base(11, 'Wireframes and the working system', 'User interface wireframes and live system');
  const shots = SCREENSHOTS[s.slug] ?? [];
  for (const [i, m] of d.mockups.entries()) {
    card(sl, 0.5 + i * 4.18, 1.45, 3.98, 3.05, m.title, m.lines, accent, 11);
    const shot = shots.find((x) => m.role.toLowerCase().split(/[ /·]+/).some((w) => w.length > 3 && x.label.toLowerCase().includes(w))) ?? shots[i];
    if (shot) {
      onProgress?.(`Adding screenshot ${i + 1} of 3…`);
      const png = await cropToPng(shot.file, 3.98 / 1.35).catch(() => null);
      if (png) {
        sl.addImage({ data: png, x: 0.5 + i * 4.18, y: 4.6, w: 3.98, h: 1.35 });
        sl.addText(`Live system · ${shot.label} view`, { x: 0.5 + i * 4.18, y: 5.97, w: 3.98, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: TEAL });
      }
    }
  }
  sl.addText(`Live demo: open the platform → ${systemLabel(s)} → Live Demo`, { x: 0.5, y: 6.4, w: 12.3, h: 0.45, fontFace: FONT, fontSize: 14, bold: true, color: TEAL });
  // 12 Feasibility + Gantt
  sl = base(12, 'Can we build it, with what, and when?', 'Feasibility, technology stack and 12-week plan');
  (['technical', 'economic', 'operational'] as const).forEach((key, i) => card(sl, 0.5 + i * 4.18, 1.45, 3.98, 1.95, `${key[0].toUpperCase()}${key.slice(1)} feasibility`, [d.feasibility[key]], TEAL, 10));
  sl.addText(d.techStack.map((x) => `${x.layer}: ${x.items.join(', ')}`).join('   |   '), { x: 0.5, y: 3.5, w: 12.3, h: 0.5, fontFace: FONT, fontSize: 10, color: MUTED });
  onProgress?.('Rendering Gantt chart…');
  const g = await renderDiagramPng(React.createElement(GanttChart, { def: d, title: 'Gantt' }));
  const gw = 12.3, gh = Math.min(2.9, gw / (g.width / g.height));
  sl.addImage({ data: g.data, x: 0.5, y: 4.05, w: gh * (g.width / g.height), h: gh });
  // 13 Conclusion
  sl = base(13, 'Summary and next steps', 'Conclusion, benefits and future roadmap');
  card(sl, 0.5, 1.45, 12.33, 2.1, 'Summary', d.conclusion.summary, INK, 13);
  card(sl, 0.5, 3.7, 6.05, 2.5, 'Benefits', d.conclusion.benefits, TEAL, 13);
  card(sl, 6.78, 3.7, 6.05, 2.5, 'Future roadmap', d.conclusion.future, INDIGO, 13);
  sl.addText('Thank you. Questions?', { x: 0.5, y: 6.3, w: 12.3, h: 0.6, fontFace: FONT, fontSize: 22, bold: true, color: INK, align: 'center' });

  onProgress?.('Writing file…');
  await pptx.writeFile({ fileName: `Group30_${s.num === '00' ? 'Option1' : `System${s.num}`}_${s.short.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '')}.pptx` });
};
