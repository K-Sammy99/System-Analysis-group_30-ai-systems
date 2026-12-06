import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import { useRoute } from './core/router';
import { PrefsProvider } from './core/prefs';
import { ToastProvider } from './core/toast';
import { AuthProvider } from './core/auth';
import { LoginPage } from './pages/LoginPage';
import { Header, Footer } from './components/Layout';
import { Home } from './pages/Home';
import { AboutPage, ArchitecturePage, NotFound, SystemsPage } from './pages/Pages';
import { SystemRoute } from './pages/SystemRoute';
import { PresentationRoute } from './presentations/PresentationPage';

const titles: Record<string, string> = {
  systems: 'Systems', login: 'Sign in', present: 'Presentation Centre', architecture: 'Architecture', about: 'About',
};

const App = () => {
  const route = useRoute();
  const [first, second, third] = route.parts;
  const mainRef = useRef<HTMLElement>(null);

  // Page transition + scroll/focus reset on route change.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const main = mainRef.current;
    if (main) {
      main.classList.remove('page-enter');
      void main.offsetWidth; // restart the CSS animation
      main.classList.add('page-enter');
    }
    document.title = first ? `${titles[first] ?? 'Page'} · Group 30 AI Systems` : 'Group 30 · 21 AI-Powered Systems';
  }, [route.path]);

  let page: React.ReactNode;
  if (!first) page = <Home />;
  else if (first === 'systems' && !second) page = <SystemsPage query={route.query.get('q') ?? ''} />;
  else if (first === 'systems' && second) page = <SystemRoute num={second} view={third} query={route.query} />;
  else if (first === 'present') page = <PresentationRoute num={second} query={route.query} />;
  else if (first === 'architecture') page = <ArchitecturePage />;
  else if (first === 'about') page = <AboutPage />;
  else if (first === 'login') page = <LoginPage next={route.query.get('next') ?? undefined} initialTab={route.query.get('tab') === 'register' ? 'register' : 'signin'} />;
  else if (first === 'register') page = <LoginPage initialTab="register" />;
  else page = <NotFound />;

  const bare = route.query.get('present') === '1';
  return (
    <>
      {!bare && <Header />}
      <main id="main" ref={mainRef} tabIndex={-1} className="page-enter" key={route.path}>{page}</main>
      {!bare && !(first === 'present' && second) && <Footer />}
    </>
  );
};

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PrefsProvider>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </PrefsProvider>
  </React.StrictMode>,
);
