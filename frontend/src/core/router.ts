import { useEffect, useState } from 'react';

// Hash routing: works on any static host (Netlify, Vercel, GitHub Pages) with no rewrite rules.
export interface Route {
  path: string;
  parts: string[];
  query: URLSearchParams;
}

const parse = (): Route => {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return { path: clean, parts: clean.split('/').filter(Boolean), query: new URLSearchParams(qs) };
};

export const useRoute = (): Route => {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
};

export const navigate = (to: string) => {
  window.location.hash = to.startsWith('#') ? to.slice(1) : to;
};

export const href = (to: string) => `#${to}`;
