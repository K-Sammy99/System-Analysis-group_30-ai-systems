import React, { useEffect, useRef } from 'react';
import { usePrefs } from '../core/prefs';

// Animated hero background: a slow-moving network of nodes (21 bright "system" nodes
// among smaller data points). Pauses when off-screen or when reduced motion is on.
export const HeroCanvas = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = usePrefs();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, frame = 0, visible = true;
    const palette = ['#6c63ff', '#1fd1c1', '#4d8df7', '#9aa5ff'];
    const pts = Array.from({ length: 64 }, (_, i) => ({
      x: Math.random(), y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00045, vy: (Math.random() - 0.5) * 0.00045,
      big: i < 21, c: palette[i % palette.length],
    }));

    // Keep-out areas: every line of text, button and icon in the hero, so no dot or line is ever drawn
    // across a word. Measured from the page, refreshed on resize and while entrance animations settle.
    let keep: { x: number; y: number; w: number; h: number }[] = [];
    const measureKeep = () => {
      const host = canvas.parentElement;
      if (!host) return;
      const origin = canvas.getBoundingClientRect();
      const rects: DOMRect[] = [];
      const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      while ((n = walk.nextNode())) {
        if (!n.textContent?.trim()) continue;
        const r = document.createRange(); r.selectNodeContents(n);
        rects.push(...Array.from(r.getClientRects()));
      }
      host.querySelectorAll('a, button, img, svg, .hero__identity').forEach((el) => rects.push(el.getBoundingClientRect()));
      const pad = 12;
      keep = rects.filter((r) => r.width > 1 && r.height > 1)
        .map((r) => ({ x: r.left - origin.left - pad, y: r.top - origin.top - pad / 2, w: r.width + pad * 2, h: r.height + pad }));
    };
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureKeep();
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const link = Math.min(170, w / 6);
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const dx = (a.x - b.x) * w, dy = (a.y - b.y) * h;
          const d = Math.hypot(dx, dy);
          if (d < link) {
            ctx.strokeStyle = theme === 'dark' ? `rgba(140,150,255,${0.22 * (1 - d / link)})` : `rgba(70,80,200,${0.18 * (1 - d / link)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
          }
        }
      }
      pts.forEach((p) => {
        ctx.fillStyle = p.c;
        ctx.globalAlpha = p.big ? 0.95 : 0.45;
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.big ? 3.2 : 1.6, 0, Math.PI * 2); ctx.fill();
        if (p.big) {
          ctx.globalAlpha = 0.15;
          ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
      // Erase the network behind text and controls, with a soft edge.
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 10;
      for (const k of keep) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(k.x, k.y, k.w, k.h, 8) : ctx.rect(k.x, k.y, k.w, k.h); ctx.fill(); }
      ctx.restore();
    };
    const step = () => {
      pts.forEach((p) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;
      });
      draw();
      if (visible && !reducedMotion) frame = requestAnimationFrame(step);
    };

    resize();
    draw();
    if (!reducedMotion) frame = requestAnimationFrame(step);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
          cancelAnimationFrame(frame);
          if (visible && !reducedMotion) frame = requestAnimationFrame(step);
        })
      : null;
    io?.observe(canvas);
    window.addEventListener('resize', resize);
    // Text reveals and font loading move things for a moment after load; re-measure for a few seconds,
    // then whenever the hero changes size.
    const settle = [150, 600, 1200, 2500, 4000].map((ms) => window.setTimeout(() => { measureKeep(); draw(); }, ms));
    const ro = typeof ResizeObserver !== 'undefined' && canvas.parentElement ? new ResizeObserver(() => { measureKeep(); draw(); }) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    document.fonts?.ready.then(() => { measureKeep(); draw(); }).catch(() => undefined);
    return () => { cancelAnimationFrame(frame); io?.disconnect(); ro?.disconnect(); settle.forEach(clearTimeout); window.removeEventListener('resize', resize); };
  }, [reducedMotion, theme]);

  return <canvas ref={ref} className="hero__canvas" aria-hidden="true" />;
};
