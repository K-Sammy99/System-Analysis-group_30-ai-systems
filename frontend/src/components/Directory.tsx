import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LuSearch, LuX, LuArrowRight, LuPlay, LuPresentation, LuSearchX } from 'react-icons/lu';
import { CATEGORIES, SYSTEMS, type AiTech, type Category, type SystemSummary } from '../data/systems';
import { useReveal } from '../core/motion';
import { href } from '../core/router';
import { SystemCard } from './SystemCard';
import { SystemArt } from './SystemArt';

const TECHS: AiTech[] = ['Computer Vision', 'NLP', 'LLM Assistant', 'Forecasting', 'Classification', 'Recommendation', 'Optimisation', 'Anomaly Detection', 'OCR', 'Speech'];

const matches = (s: SystemSummary, q: string) => {
  if (!q) return true;
  const hay = [s.num, s.name, s.short, s.tagline, s.problem, s.category, ...s.ai, ...s.tech, ...s.roles].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
};

export const Directory = ({ initialQuery = '' }: { initialQuery?: string }) => {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [tech, setTech] = useState<AiTech | 'All'>('All');
  const [preview, setPreview] = useState<SystemSummary | null>(null);

  const results = useMemo(
    () => SYSTEMS.filter((s) => matches(s, query) && (category === 'All' || s.category === category) && (tech === 'All' || s.tech.includes(tech))),
    [query, category, tech],
  );
  const gridRef = useReveal<HTMLDivElement>([results.length, query, category, tech]);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c, SYSTEMS.filter((s) => s.category === c).length])), []);
  const reset = () => { setQuery(''); setCategory('All'); setTech('All'); };

  return (
    <div className="directory">
      <div className="directory__controls">
        <label className="search-field">
          <LuSearch aria-hidden="true" />
          <span className="sr-only">Search systems</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, problem, AI module or user role…" aria-describedby="directory-count" />
          {query && (
            <button className="icon-btn icon-btn--sm" onClick={() => setQuery('')} aria-label="Clear search"><LuX /></button>
          )}
        </label>
        <label className="select-field">
          <span className="sr-only">Filter by AI technology</span>
          <select value={tech} onChange={(e) => setTech(e.target.value as AiTech | 'All')}>
            <option value="All">All AI technologies</option>
            {TECHS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <div className="chip-row" role="group" aria-label="Filter by category">
        <button className={`chip${category === 'All' ? ' is-active' : ''}`} aria-pressed={category === 'All'} onClick={() => setCategory('All')}>
          All <span className="chip__count">{SYSTEMS.length}</span>
        </button>
        {CATEGORIES.map((c) => (
          <button key={c} className={`chip${category === c ? ' is-active' : ''}`} aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c} <span className="chip__count">{counts[c]}</span>
          </button>
        ))}
      </div>
      <p id="directory-count" className="directory__count" aria-live="polite">
        Showing {results.length} of {SYSTEMS.length} systems
      </p>
      {results.length === 0 ? (
        <div className="empty-state">
          <LuSearchX size={40} aria-hidden="true" />
          <h3>No systems match those filters</h3>
          <p>Try a broader word such as “forecast” or “vision”, or clear the filters.</p>
          <button className="btn btn--primary" onClick={reset}>Clear all filters</button>
        </div>
      ) : (
        <div className="card-grid" ref={gridRef}>
          {results.map((s) => (
            <div key={s.num} className="card-grid__cell">
              <SystemCard system={s} />
              <button className="preview-trigger" onClick={() => setPreview(s)} aria-label={`Quick preview of ${s.short}`}>
                Quick preview
              </button>
            </div>
          ))}
        </div>
      )}
      <PreviewModal system={preview} onClose={() => setPreview(null)} />
    </div>
  );
};

const PreviewModal = ({ system, onClose }: { system: SystemSummary | null; onClose: () => void }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState<SystemSummary | null>(system);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (system) { setShown(system); setLeaving(false); }
    else if (shown) {
      setLeaving(true);
      const t = window.setTimeout(() => { setShown(null); setLeaving(false); }, 220);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [system]);

  useEffect(() => {
    if (!system) return;
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [system, onClose]);

  if (!shown) return null;
  const s = shown;
  return (
    <div className={`modal-backdrop${leaving ? ' is-leaving' : ''}`} onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="preview-title" onClick={(e) => e.stopPropagation()}
        style={{ ['--accent' as string]: s.accent }}>
        <button ref={closeRef} className="icon-btn modal__close" onClick={onClose} aria-label="Close preview"><LuX /></button>
        <SystemArt system={s} height={170} />
        <div className="modal__body">
          <span className="pill pill--accent">System {s.num} · {s.category}</span>
          <h3 id="preview-title">{s.name}</h3>
          <p className="modal__problem"><strong>Problem.</strong> {s.problem}</p>
          <div className="modal__cols">
            <div>
              <h4>Users</h4>
              <ul className="dot-list">{s.roles.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <div>
              <h4>Four AI modules</h4>
              <ol className="num-list">{s.ai.map((a) => <li key={a}>{a}</li>)}</ol>
            </div>
          </div>
          <div className="system-card__actions">
            <a className="btn btn--primary btn--sm" href={href(`/systems/${s.num}`)} onClick={onClose}>View System <LuArrowRight aria-hidden="true" /></a>
            <a className="btn btn--ghost btn--sm" href={href(`/systems/${s.num}/demo`)} onClick={onClose}><LuPlay aria-hidden="true" /> Live Demo</a>
            <a className="btn btn--ghost btn--sm" href={href(`/present/${s.num}`)} onClick={onClose}><LuPresentation aria-hidden="true" /> Present</a>
          </div>
        </div>
      </div>
    </div>
  );
};
