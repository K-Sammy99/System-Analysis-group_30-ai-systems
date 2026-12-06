// Client for the Group 30 API. The API is used only when the page is served by the backend
// (same origin, e.g. http://localhost:8000); on static hosting the platform runs in local demo mode.
// No secrets live here: the session is an HttpOnly cookie the page cannot read, and the CSRF token
// is held in memory and sent as a header on writes.

let csrf: string | null = null;
export const setCsrf = (t: string | null) => { csrf = t; };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const api = async <T,>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> => {
  const method = init.method ?? 'GET';
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers['content-type'] = 'application/json';
  if (csrf && method !== 'GET') headers['x-csrf-token'] = csrf;
  const res = await fetch(`api/${path}`, { method, headers, credentials: 'same-origin', body: init.body !== undefined ? JSON.stringify(init.body) : undefined });
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`);
  return data as T;
};

let online: Promise<boolean> | null = null;
/** True when the backend answers /api/health on this origin (checked once per page load).
 *  The backend marks the pages it serves with <meta name="g30-api">; static hosting has no marker,
 *  so no request is made there. */
export const apiAvailable = () => {
  if (!document.querySelector('meta[name="g30-api"]')) return Promise.resolve(false);
  if (!online) {
    online = (async () => {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 2500);
        const res = await fetch('api/health', { signal: ctrl.signal, credentials: 'same-origin' });
        clearTimeout(t);
        if (!res.ok) return false;
        const body = await res.json();
        return body?.status === 'ok';
      } catch { return false; }
    })();
  }
  return online;
};
