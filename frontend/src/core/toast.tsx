import React, { createContext, useCallback, useContext, useState } from 'react';
import { LuCircleCheck, LuInfo, LuTriangleAlert, LuX } from 'react-icons/lu';

type Kind = 'success' | 'info' | 'error';
interface Toast { id: number; kind: Kind; title: string; body?: string }
interface ToastApi { notify: (kind: Kind, title: string, body?: string) => void }

const ToastContext = createContext<ToastApi>({ notify: () => undefined });
let nextId = 1;

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const notify = useCallback((kind: Kind, title: string, body?: string) => {
    const id = nextId++;
    setToasts((t) => [...t.slice(-3), { id, kind, title, body }]);
    window.setTimeout(() => dismiss(id), 4800);
  }, []);
  const icon = { success: <LuCircleCheck />, info: <LuInfo />, error: <LuTriangleAlert /> };
  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="toast-stack" role="region" aria-live="polite" aria-label="Notifications">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.kind}`} role="status">
            <span className="toast__icon" aria-hidden="true">{icon[t.kind]}</span>
            <div className="toast__text">
              <strong>{t.title}</strong>
              {t.body && <span>{t.body}</span>}
            </div>
            <button className="icon-btn icon-btn--sm" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <LuX />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
