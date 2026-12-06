import React, { useEffect, useState } from 'react';
import { LuMenu, LuMoon, LuSun, LuX, LuSparkles, LuPause, LuLogIn, LuUserRound } from 'react-icons/lu';
import { useAuth } from '../core/auth';
import { href, useRoute } from '../core/router';
import { usePrefs } from '../core/prefs';
import { MARKETPLACE, SYSTEMS } from '../data/systems';

export const Logo = ({ size = 34 }: { size?: number }) => {
  const gid = `g30-logo-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo-mark">
    <defs>
      <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#6c63ff" />
        <stop offset="1" stopColor="#1fd1c1" />
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="38" height="38" rx="11" fill={`url(#${gid})`} />
    <path d="M12 14h9M12 14v12h9v-6h-4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="28" cy="14" r="2.4" fill="#fff" />
    <circle cx="28" cy="26" r="2.4" fill="#fff" fillOpacity="0.75" />
    <path d="M28 16.4v7.2" stroke="#fff" strokeWidth="1.6" strokeOpacity="0.8" />
  </svg>
  );
};

const NAV = [
  { to: '/', label: 'Home', match: (p: string) => p === '/' },
  { to: '/systems', label: 'Systems', match: (p: string) => p.startsWith('/systems') },
  { to: '/present', label: 'Presentation Centre', match: (p: string) => p.startsWith('/present') },
  { to: '/architecture', label: 'Architecture', match: (p: string) => p.startsWith('/architecture') },
  { to: '/about', label: 'Group 30', match: (p: string) => p.startsWith('/about') },
];

export const Header = () => {
  const { path } = useRoute();
  const { theme, toggleTheme, reducedMotion, toggleMotion } = usePrefs();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="site-header__inner container">
        <a className="brand" href={href('/')} aria-label="Group 30 home">
          <Logo />
          <span className="brand__text">
            <strong>Group 30</strong>
            <small>21 AI-Powered Systems</small>
          </span>
        </a>
        <nav className={`main-nav${open ? ' is-open' : ''}`} aria-label="Main">
          <ul>
            {NAV.map((n) => (
              <li key={n.to}>
                <a href={href(n.to)} className={n.match(path) ? 'is-active' : undefined} aria-current={n.match(path) ? 'page' : undefined}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header-tools">
          <a className={`user-chip${user ? ' is-signed' : ''}`} href={href('/login')} aria-label={user ? `Signed in as ${user.name}, account` : 'Sign in'}>
            {user ? <LuUserRound aria-hidden="true" /> : <LuLogIn aria-hidden="true" />}<span>{user ? user.name.split(' ')[0] : 'Sign in'}</span>
          </a>
          <button className="icon-btn" onClick={toggleMotion} aria-pressed={reducedMotion}
            aria-label={reducedMotion ? 'Turn animations on' : 'Reduce motion'} data-tip={reducedMotion ? 'Animations off' : 'Reduce motion'}>
            {reducedMotion ? <LuPause /> : <LuSparkles />}
          </button>
          <button className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            data-tip={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
            {theme === 'dark' ? <LuSun /> : <LuMoon />}
          </button>
          <button className="icon-btn menu-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <LuX /> : <LuMenu />}
          </button>
        </div>
      </div>
    </header>
  );
};

export const Footer = () => (
  <footer className="site-footer">
    <div className="container site-footer__grid">
      <div>
        <a className="brand" href={href('/')} aria-label="Group 30 home">
          <Logo />
          <span className="brand__text"><strong>Group 30</strong><small>System Analysis &amp; Design</small></span>
        </a>
        <p className="muted">
          A Level 200 Computer Science project: 21 AI-powered business systems, each analysed with requirements, use cases,
          DFDs, an ERD and a layered architecture, and demonstrated live.
        </p>
      </div>
      <div>
        <h4>Option 1 and Systems 01–10</h4>
        <ul className="footer-links">
          <li><a href={href(`/systems/${MARKETPLACE.num}`)}>Option 1 · {MARKETPLACE.short}</a></li>
          {SYSTEMS.slice(0, 10).map((s) => <li key={s.num}><a href={href(`/systems/${s.num}`)}>{s.num} · {s.short}</a></li>)}
        </ul>
      </div>
      <div>
        <h4>Systems 11–21</h4>
        <ul className="footer-links">
          {SYSTEMS.slice(10).map((s) => <li key={s.num}><a href={href(`/systems/${s.num}`)}>{s.num} · {s.short}</a></li>)}
        </ul>
      </div>
      <div>
        <h4>Platform</h4>
        <ul className="footer-links">
          <li><a href={href('/systems')}>System directory</a></li>
          <li><a href={href('/present')}>Presentation Centre</a></li>
          <li><a href={href('/architecture')}>Architecture</a></li>
          <li><a href={href('/about')}>About Group 30</a></li>
        </ul>
        <p className="muted small">All people, businesses and records shown are fictional sample data.</p>
      </div>
    </div>
    <div className="container site-footer__base">
      <span>© {new Date().getFullYear()} Group 30 · System Analysis &amp; Design</span>
      <span>AI results are labelled: Trained model · Rules · Simulated</span>
    </div>
  </footer>
);
