import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuZoomIn, LuZoomOut, LuMaximize2, LuX, LuDownload, LuImage, LuRotateCcw, LuActivity } from 'react-icons/lu';

// Wraps a generated SVG diagram with zoom, pan, full-screen viewing and SVG/PNG export.
// Zoom: buttons, Ctrl/⌘ + wheel (plain wheel in full-screen), keyboard + / - / 0. Pan: drag.

const resolveVars = (svg: SVGSVGElement) => {
  const style = getComputedStyle(svg);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  let text = new XMLSerializer().serializeToString(clone);
  text = text.replace(/var\((--[\w-]+)\)/g, (_, name) => style.getPropertyValue(name).trim() || '#888');
  return text;
};

const download = (href: string, filename: string) => {
  const a = document.createElement('a');
  a.href = href; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
};

export const exportSvg = (svg: SVGSVGElement, filename: string) => {
  const blob = new Blob([resolveVars(svg)], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  download(url, `${filename}.svg`);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

/** Renders an SVG element to a PNG data URL (used for PNG export and PowerPoint slides). */
export const svgToPng = (svg: SVGSVGElement, scale = 2): Promise<{ data: string; width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const vb = svg.viewBox.baseVal;
    const width = Math.round((vb?.width || svg.clientWidth) * scale), height = Math.round((vb?.height || svg.clientHeight) * scale);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas unavailable'));
      ctx.drawImage(img, 0, 0, width, height);
      resolve({ data: canvas.toDataURL('image/png'), width, height });
    };
    img.onerror = () => reject(new Error('Could not render diagram'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(resolveVars(svg));
  });

const useZoomPan = (wheelAlways: boolean) => {
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const zoomBy = useCallback((f: number) => setT((s) => ({ ...s, k: Math.min(6, Math.max(0.5, s.k * f)) })), []);
  const reset = useCallback(() => setT({ k: 1, x: 0, y: 0 }), []);
  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, ox: t.x, oy: t.y };
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!drag.current) return;
      const d = drag.current;
      setT((s) => ({ ...s, x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
    },
    onPointerUp: () => { drag.current = null; },
    onWheel: (e: React.WheelEvent) => {
      if (!wheelAlways && !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    },
  };
  return { t, zoomBy, reset, handlers };
};

const Stage = ({ children, wheelAlways, label, filename, compact }:
  { children: React.ReactNode; wheelAlways: boolean; label: string; filename: string; compact?: boolean; }) => {
  const { t, zoomBy, reset, handlers } = useZoomPan(wheelAlways);
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  // Animated data flows: moving dashes along every arrow (on by default; off with reduced motion).
  const [flowing, setFlowing] = useState(() => { try { return localStorage.getItem('g30-diagram-flow') !== '0'; } catch { return true; } });
  const toggleFlow = () => setFlowing((f) => { try { localStorage.setItem('g30-diagram-flow', f ? '0' : '1'); } catch { /* ignore */ } return !f; });
  const svg = () => ref.current?.querySelector('svg') as SVGSVGElement | null;
  // Entrance: the diagram's parts appear in a short stagger the first time it scrolls into view.
  useEffect(() => {
    const el = ref.current?.querySelector('.diagram__canvas') as HTMLElement | null;
    const s = el?.querySelector('svg');
    if (!el || !s) return;
    Array.from(s.children).forEach((c, i) => (c as SVGElement).style.setProperty('--i', String(Math.min(i, 40))));
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('dg-enter'); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') zoomBy(1.2);
    else if (e.key === '-') zoomBy(1 / 1.2);
    else if (e.key === '0') reset();
  };
  // Wheel listeners must be non-passive to preventDefault.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fn = (e: WheelEvent) => { if (wheelAlways || e.ctrlKey || e.metaKey) e.preventDefault(); };
    el.addEventListener('wheel', fn, { passive: false });
    return () => el.removeEventListener('wheel', fn);
  }, [wheelAlways]);

  return (
    <>
      <div className={`diagram__toolbar${compact ? ' diagram__toolbar--compact' : ''}`} role="toolbar" aria-label={`${label} controls`}>
        {!compact && <>
          <button className="icon-btn icon-btn--sm" onClick={() => zoomBy(1.2)} aria-label="Zoom in" data-tip="Zoom in"><LuZoomIn /></button>
          <button className="icon-btn icon-btn--sm" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" data-tip="Zoom out"><LuZoomOut /></button>
          <button className="icon-btn icon-btn--sm" onClick={reset} aria-label="Reset view" data-tip="Reset"><LuRotateCcw /></button>
          <span className="diagram__zoom" aria-live="polite">{Math.round(t.k * 100)}%</span>
          <button className={`icon-btn icon-btn--sm${flowing ? ' is-on' : ''}`} onClick={toggleFlow} aria-pressed={flowing} aria-label="Animate data flows" data-tip="Animate flows" data-flow-toggle><LuActivity /></button>
          <button className="icon-btn icon-btn--sm" onClick={() => { const s = svg(); if (s) exportSvg(s, filename); }} aria-label="Download SVG" data-tip="SVG"><LuDownload /></button>
          <button className="icon-btn icon-btn--sm" onClick={async () => { const s = svg(); if (s) { const p = await svgToPng(s, 2); download(p.data, `${filename}.png`); } }} aria-label="Download PNG" data-tip="PNG"><LuImage /></button>
        </>}
        {!wheelAlways && <button className="icon-btn icon-btn--sm" onClick={() => setFull(true)} aria-label={`Open ${label} full screen`} data-tip="Full screen"><LuMaximize2 /></button>}
      </div>
      <div className="diagram__viewport" ref={ref} tabIndex={0} onKeyDown={onKey} aria-label={`${label}. Drag to pan; Ctrl and scroll, or plus and minus keys, to zoom.`} {...handlers}>
        <div className={`diagram__canvas${flowing ? ' dg-flowing' : ''}`} style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.k})` }}>{children}</div>
      </div>
      {full && <FullScreen label={label} filename={filename} onClose={() => setFull(false)}>{children}</FullScreen>}
    </>
  );
};

const FullScreen = ({ children, label, filename, onClose }: { children: React.ReactNode; label: string; filename: string; onClose: () => void }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', k, true);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k, true); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [onClose]);
  return createPortal(
    <div className="diagram-full" role="dialog" aria-modal="true" aria-label={`${label} (full screen)`}>
      <div className="diagram-full__bar">
        <strong>{label}</strong>
        <span className="muted small">Scroll to zoom · drag to pan · Esc to close</span>
        <button ref={closeRef} className="icon-btn" onClick={onClose} aria-label="Close full screen"><LuX /></button>
      </div>
      <div className="diagram diagram--full"><Stage wheelAlways label={label} filename={filename}>{children}</Stage></div>
    </div>,
    document.body,
  );
};

export const DiagramFrame = ({ label, filename, children, compact, caption }:
  { label: string; filename: string; children: React.ReactNode; compact?: boolean; caption?: string }) => (
  <figure className={`diagram${compact ? ' diagram--compact' : ''}`}>
    <Stage wheelAlways={false} label={label} filename={filename} compact={compact}>{children}</Stage>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);
