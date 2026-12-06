import React, { useEffect, useState } from 'react';
import { LuArrowRight, LuChevronLeft, LuChevronRight, LuFileDown, LuPlay, LuPresentation, LuX, LuFileText } from 'react-icons/lu';
import { MARKETPLACE } from '../data/systems';
import { href } from '../core/router';

// Group 30's first option: the original AI-Powered Online Marketplace proposal (the uploaded PDF).
// The 13 page images were rendered from that PDF; the PDF itself is served for download.

export const PDF_URL = 'option1/Group30_System_Analysis_Project.pdf';
export const PAGE_TITLES = [
  'Title', 'Problem statement & objectives', 'Scope & stakeholders', 'System requirements', 'AI features', 'Use case diagram',
  'DFD Level 0 (context)', 'DFD Level 1', 'Entity relationship diagram', 'System architecture', 'User interface mockups',
  'Feasibility, technology & plan', 'Conclusion',
];
export const pageImage = (n: number) => `option1/page-${String(n).padStart(2, '0')}.jpg`;

/** Thumbnails of the 13 original pages with a full-size viewer. */
export const OriginalProposal = ({ compact = false }: { compact?: boolean }) => {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      else if (e.key === 'ArrowRight') setOpen((n) => Math.min(13, (n ?? 1) + 1));
      else if (e.key === 'ArrowLeft') setOpen((n) => Math.max(1, (n ?? 1) - 1));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const pages = compact ? [1, 2, 5, 6, 9, 11] : Array.from({ length: 13 }, (_, i) => i + 1);
  return (
    <div className="proposal">
      <ol className={`proposal__grid${compact ? ' proposal__grid--compact' : ''}`} aria-label="Pages of the original proposal">
        {pages.map((n) => (
          <li key={n}>
            <button className="proposal__thumb" onClick={() => setOpen(n)} aria-label={`Open page ${n}: ${PAGE_TITLES[n - 1]}`}>
              <img src={pageImage(n)} alt="" loading="lazy" width={320} height={180} />
              <span><b>{n}</b> {PAGE_TITLES[n - 1]}</span>
            </button>
          </li>
        ))}
      </ol>
      {open !== null && (
        <div className="proposal__viewer" role="dialog" aria-modal="true" aria-label={`Original proposal, page ${open} of 13`} onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
          <div className="proposal__viewer-bar">
            <strong>Page {open} / 13 · {PAGE_TITLES[open - 1]}</strong>
            <span className="btn-row">
              <button className="icon-btn icon-btn--sm" onClick={() => setOpen(Math.max(1, open - 1))} disabled={open === 1} aria-label="Previous page"><LuChevronLeft /></button>
              <button className="icon-btn icon-btn--sm" onClick={() => setOpen(Math.min(13, open + 1))} disabled={open === 13} aria-label="Next page"><LuChevronRight /></button>
              <a className="icon-btn icon-btn--sm" href={PDF_URL} download aria-label="Download the PDF"><LuFileDown /></a>
              <button className="icon-btn icon-btn--sm" onClick={() => setOpen(null)} aria-label="Close" autoFocus><LuX /></button>
            </span>
          </div>
          <img src={pageImage(open)} alt={`Page ${open} of the Group 30 proposal: ${PAGE_TITLES[open - 1]}`} />
        </div>
      )}
    </div>
  );
};

/** Home-page feature block for Option 1. */
export const OptionOneSection = () => (
  <section className="section option-one" aria-labelledby="option-one-title" style={{ ['--accent' as string]: MARKETPLACE.accent }}>
    <div className="container">
      <div className="option-one__grid">
        <div data-reveal>
          <span className="eyebrow">Our first option · Group 30’s original proposal</span>
          <h2 id="option-one-title">Option 1: {MARKETPLACE.name}</h2>
          <p>{MARKETPLACE.tagline}</p>
          <ul className="option-one__ai">
            {MARKETPLACE.ai.map((a, i) => <li key={a}><b>{i + 1}</b>{a}</li>)}
          </ul>
          <p className="small muted">Built from our 13-page proposal: the same requirements, use cases, DFDs, ERD, architecture and 12-week plan, now with a working demo and a 13-slide deck.</p>
          <div className="hero__actions option-one__actions">
            <a className="btn btn--primary" href={href('/systems/00')}>Explore Option 1 <LuArrowRight aria-hidden="true" /></a>
            <a className="btn btn--ghost" href={href('/systems/00/demo')}><LuPlay aria-hidden="true" /> Live demo</a>
            <a className="btn btn--ghost" href={href('/present/00')}><LuPresentation aria-hidden="true" /> Present 13 slides</a>
            <a className="btn btn--ghost" href={PDF_URL} download><LuFileText aria-hidden="true" /> Original PDF</a>
          </div>
        </div>
        <a className="option-one__cover" href={href('/systems/00')} data-reveal aria-label="Open Option 1">
          <img src={pageImage(1)} alt="Title page of the Group 30 proposal: AI-Powered Online Marketplace" width={640} height={360} />
        </a>
      </div>
      <h3 className="option-one__pages-title" data-reveal>Pages from the original proposal</h3>
      <div data-reveal><OriginalProposal compact /></div>
    </div>
  </section>
);
