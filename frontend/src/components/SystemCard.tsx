import React from 'react';
import { LuArrowRight, LuPlay, LuPresentation } from 'react-icons/lu';
import { systemLabel, type SystemSummary } from '../data/systems';
import { href } from '../core/router';
import { SystemArt } from './SystemArt';

export const SystemCard = ({ system }: { system: SystemSummary }) => (
  <article className="system-card" data-reveal style={{ ['--accent' as string]: system.accent }}>
    <SystemArt system={system} />
    <div className="system-card__body">
      <div className="system-card__meta">
        <span className="pill pill--accent">{systemLabel(system)}</span>
        <span className="system-card__cat">{system.category}</span>
      </div>
      <h3 className="system-card__title">{system.name}</h3>
      <p className="system-card__desc">{system.tagline}</p>
      <ul className="tag-list" aria-label="Main AI technologies">
        {system.tech.map((t) => <li key={t} className="tag">{t}</li>)}
      </ul>
      <div className="system-card__actions">
        <a className="btn btn--primary btn--sm" href={href(`/systems/${system.num}`)}>
          View System <LuArrowRight aria-hidden="true" />
        </a>
        <a className="btn btn--ghost btn--sm" href={href(`/systems/${system.num}/demo`)} aria-label={`Live demo of ${system.short}`}>
          <LuPlay aria-hidden="true" /> Live Demo
        </a>
        <a className="btn btn--ghost btn--sm" href={href(`/present/${system.num}`)} aria-label={`Presentation for ${system.short}`}>
          <LuPresentation aria-hidden="true" /> Present
        </a>
      </div>
    </div>
  </article>
);
