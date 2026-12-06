import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LuTicket, LuCalendarRange, LuDoorOpen, LuBot, LuCheck, LuX, LuScanLine, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart } from '../../components/charts';
import { modelCard } from '../model';
import { ARRIVAL_PROFILE, ATTENDANCE_MODEL, BOT_MODEL, botReasons, botRisk, forecastSales, planGates, recommend, simulateGate, slotLabel, type Session } from './ai';
import { code, seedEvents, type EventsState, type Order } from './seed';
import { encodeQr, qrPath } from '../../core/qr';

type Ctx = { s: EventsState; update: ReturnType<typeof useDemoState<EventsState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const ghs = (n: number) => `GH₵ ${Math.round(n).toLocaleString()}`;
const MOMO = /^0(2[034]|5[0345]|59|27|57|26|56)\d{7}$/;
const prefix = (title: string) => title.split(' ').map((w) => w[0]).join('').slice(0, 3).toUpperCase();

export default function EventsDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<EventsState>('15', seedEvents);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'attendee');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="15" title="Events & Ticketing" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Events, orders, gates and scans restored.'); }}
      roles={[
        { id: 'attendee', label: 'Attendee', icon: <LuTicket /> },
        { id: 'organiser', label: 'Event organiser', icon: <LuCalendarRange /> },
        { id: 'security', label: 'Gate security', icon: <LuDoorOpen /> },
      ]}>
      {role === 'attendee' && <AttendeeView {...ctx} />}
      {role === 'organiser' && <OrganiserView {...ctx} />}
      {role === 'security' && <SecurityView {...ctx} />}
    </DemoShell>
  );
}

const issue = (s: EventsState, eventId: string, qty: number) => {
  const e = s.events.find((x) => x.id === eventId)!;
  const used = s.orders.filter((o) => o.event === eventId).reduce((t, o) => t + o.codes.length, 0) + s.orders.filter((o) => o.event === eventId && o.status === 'Held').reduce((t, o) => t + o.qty, 0);
  return Array.from({ length: qty }, (_, i) => code(prefix(e.title), 20 + used + i));
};

// ------------------------------------------------------------------ Attendee
const AttendeeView = ({ s, update, notify }: Ctx) => {
  const allTags = [...new Set(s.events.flatMap((e) => e.tags))].sort();
  const recs = recommend(s.interests, s.history, s.events);
  const [sel, setSel] = useState(recs[0]?.e.id ?? 'E1');
  const [qty, setQty] = useState(2);
  const [phone, setPhone] = useState('024 555 0192');
  const mounted = useRef(Date.now());
  const pointer = useRef(0);
  const [mine, setMine] = useState<string[]>([]);
  useEffect(() => { mounted.current = Date.now(); pointer.current = 0; }, []);
  const toggle = (t: string) => update((x) => ({ ...x, interests: x.interests.includes(t) ? x.interests.filter((y) => y !== t) : [...x.interests, t] }));
  const e = s.events.find((x) => x.id === sel)!;
  const buy = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!(qty >= 1 && qty <= 4)) { notify('error', 'Choose 1–4 tickets'); return; }
    if (!MOMO.test(phone.replace(/\s/g, ''))) { notify('error', 'Enter a valid Ghana mobile-money number', 'e.g. 024 123 4567'); return; }
    if (e.sold + qty > e.capacity) { notify('error', 'Not enough tickets left'); return; }
    const recent = s.orders.filter((o) => o.buyer === 'You' && Date.now() - new Date(o.at).getTime() < 3600e3).length;
    const session: Session = { seconds_to_checkout: Math.round((Date.now() - mounted.current) / 1000), tickets_in_order: qty, accounts_on_device: 1, orders_from_ip_last_hour: recent, pointer_events: pointer.current };
    const p = botRisk(session).p;
    const held = p >= BOT_MODEL.threshold!;
    const codes = held ? [] : issue(s, e.id, qty);
    const order: Order = { id: uid('OR'), event: e.id, buyer: 'You', qty, total: qty * e.price, session, p, status: held ? 'Held' : 'Confirmed', codes, at: new Date().toISOString() };
    update((x) => ({ ...x, orders: [...x.orders, order], history: [...new Set([...x.history, e.id])], events: held ? x.events : x.events.map((y) => (y.id === e.id ? { ...y, sold: y.sold + qty } : y)) }),
      { actor: 'Attendee (you)', action: `${held ? 'Order held for review' : 'Bought'} ${qty} × ${e.title} (${ghs(order.total)}, bot risk ${pct(p)}; ${session.seconds_to_checkout}s, ${session.pointer_events} pointer events)` });
    setMine((m) => [...m, order.id]);
    held ? notify('info', 'Order held for a quick check', 'The organiser will confirm it shortly; you have not been charged.')
      : notify('success', 'Tickets confirmed', `${qty} e-ticket(s) sent by SMS (simulated payment).`);
    mounted.current = Date.now(); pointer.current = 0;
  };
  const myOrders = s.orders.filter((o) => mine.includes(o.id) || o.buyer === 'You');
  return (
    <div className="demo-grid" onPointerMove={() => { pointer.current++; }}>
      <Panel title="Your interests">
        <div className="chip-row">{allTags.map((t) => <button key={t} className={`chip${s.interests.includes(t) ? ' is-active' : ''}`} onClick={() => toggle(t)} aria-pressed={s.interests.includes(t)}>{t}</button>)}</div>
      </Panel>
      <Panel title="Recommended for you" actions={<AiBadge kind="rules" />}>
        {recs.length === 0 ? <p className="muted">Pick some interests.</p> : (
          <ul className="list-rows">{recs.map((r) => (
            <li key={r.e.id} className="list-rows__block"><strong>{r.e.title} · {pct(r.score)} match</strong>
              <span className="small">{new Date(r.e.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {r.e.venue} · {ghs(r.e.price)} · matches {r.match.join(', ')}</span>
              <button className="btn btn--sm btn--ghost" onClick={() => setSel(r.e.id)}>{sel === r.e.id ? 'Selected' : 'Choose'}</button></li>
          ))}</ul>
        )}
      </Panel>
      <Panel title={`Buy tickets · ${e.title}`} className="span-2" actions={<AiBadge kind="trained" />}>
        <form className="form-grid" onSubmit={buy}>
          <label className="field"><span>Tickets (max 4)</span><select value={qty} onChange={(ev) => setQty(Number(ev.target.value))}>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></label>
          <label className="field"><span>MoMo number</span><input value={phone} onChange={(ev) => setPhone(ev.target.value)} inputMode="tel" /></label>
          <div className="quote-box"><div><span>{qty} × {ghs(e.price)}</span><b>{ghs(qty * e.price)}</b></div><div><span>Left</span><b>{(e.capacity - e.sold).toLocaleString()}</b></div><button className="btn btn--primary" type="submit">Pay with MoMo</button></div>
        </form>
        <p className="model-card">Your checkout is scored from real signals on this page: time since it opened and pointer or touch movements. Fast checkouts with no movement look automated.</p>
        {myOrders.length > 0 && (
          <ul className="ticket-list">{myOrders.slice().reverse().map((o) => (
            <li key={o.id} className={o.status === 'Held' ? 'is-held' : ''}><strong>{s.events.find((x) => x.id === o.event)!.title}</strong>
              <span className="small">{o.status} · bot risk {pct(o.p)}</span>
              {o.codes.length > 0 && <div className="qr-tickets">{o.codes.map((c) => <QrTicket key={c} code={c} />)}</div>}</li>
          ))}</ul>
        )}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Organiser
const OrganiserView = ({ s, update, notify }: Ctx) => {
  const rows = s.events.map((e) => ({ e, f: forecastSales(e) }));
  const held = s.orders.filter((o) => o.status === 'Held');
  const burst = () => {
    const bots: Order[] = Array.from({ length: 6 }, (_, i) => {
      const session: Session = { seconds_to_checkout: 2 + (i % 3), tickets_in_order: 4, accounts_on_device: 3 + i, orders_from_ip_last_hour: 4 + i, pointer_events: i % 2 };
      return { id: uid('OR'), event: 'E1', buyer: `acct_${7310 + i}`, qty: 4, total: 800, session, p: botRisk(session).p, status: 'Held', codes: [], at: new Date().toISOString() };
    });
    update((x) => ({ ...x, orders: [...x.orders, ...bots] }), { actor: 'Checkout', action: `6 orders of 4 tickets held (bot risk ${pct(Math.min(...bots.map((b) => b.p)))}–${pct(Math.max(...bots.map((b) => b.p)))})` });
    notify('info', '6 suspicious orders held', '24 tickets kept off the market until reviewed.');
  };
  const decide = (o: Order, release: boolean) => {
    if (release) {
      update((x) => ({ ...x, orders: x.orders.map((y) => (y.id === o.id ? { ...y, status: 'Confirmed', codes: issue(x, o.event, o.qty) } : y)), events: x.events.map((e) => (e.id === o.event ? { ...e, sold: e.sold + o.qty } : e)) }), { actor: 'Organiser Dede', action: `Released order ${o.id} (${o.qty} tickets)` });
      notify('success', 'Order released', 'Tickets issued to the buyer.');
    } else {
      update((x) => ({ ...x, orders: x.orders.map((y) => (y.id === o.id ? { ...y, status: 'Cancelled & refunded' } : y)) }), { actor: 'Organiser Dede', action: `Cancelled and refunded order ${o.id} (${o.qty} tickets returned to sale)` });
      notify('success', 'Order cancelled', `${ghs(o.total)} refunded (simulated); tickets back on sale.`);
    }
  };
  const cancelAllBots = () => { held.filter((o) => o.p >= 0.9).forEach((o) => decide(o, false)); };
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Tickets sold" value={s.events.reduce((t, e) => t + e.sold, 0).toLocaleString()} />
        <Kpi label="Held orders" value={held.length} tone="#f2a03d" />
        <Kpi label="Cancelled (bots)" value={s.orders.filter((o) => o.status === 'Cancelled & refunded').length} tone="#ef4f6b" />
        <Kpi label="Forecast attendance (E1)" value={rows[0].f.attendance.toLocaleString()} note={`${pct(rows[0].f.final)} sold × 92% show-up`} />
      </div>
      <Panel title="Sales forecast" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Event</th><th>Days left</th><th>Sold now</th><th>Forecast final</th><th>Tickets</th><th>Outlook</th></tr></thead>
          <tbody>{rows.map(({ e, f }) => (
            <tr key={e.id}><td>{e.title}</td><td>{e.daysLeft}</td><td>{pct(f.share)}</td><td>{pct(f.final)} <small>({pct(f.low)}–{pct(f.high)})</small></td><td>{f.tickets.toLocaleString()} / {e.capacity.toLocaleString()}</td>
              <td><span className="status-tag" style={{ ['--tone' as string]: f.high >= 0.98 ? '#ef4f6b' : f.final < 0.55 ? '#f2a03d' : '#3fbf7f' }}>{f.high >= 0.98 ? 'May sell out' : f.final < 0.55 ? 'Needs promotion' : 'On track'}</span></td></tr>
          ))}</tbody>
        </table></div>
        <p className="model-card">{modelCard(ATTENDANCE_MODEL)}</p>
      </Panel>
      <Panel title={`Held orders (${held.length})`} className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="btn-row" style={{ marginBottom: 8 }}>
          <button className="btn btn--ghost btn--sm" onClick={burst}><LuBot aria-hidden="true" /> Simulate bot burst at release</button>
          {held.some((o) => o.p >= 0.9) && <button className="btn btn--danger btn--sm" onClick={cancelAllBots}>Cancel all ≥ 90% ({held.filter((o) => o.p >= 0.9).length})</button>}
        </div>
        {held.length === 0 ? <p className="muted">No orders held.</p> : (
          <ul className="list-rows">{held.map((o) => (
            <li key={o.id} className="list-rows__block"><strong>{o.id} · {o.buyer} · {o.qty} × {s.events.find((e) => e.id === o.event)!.title} · bot risk {pct(o.p)}</strong>
              <span className="small">{botReasons(o.session).join(' · ') || 'no single strong signal'}</span>
              <span className="btn-row"><button className="btn btn--sm btn--ghost" onClick={() => decide(o, true)}><LuCheck aria-hidden="true" /> Release</button><button className="btn btn--sm btn--danger" onClick={() => decide(o, false)}><LuX aria-hidden="true" /> Cancel & refund</button></span></li>
          ))}</ul>
        )}
        <p className="model-card">{modelCard(BOT_MODEL)}</p>
        <HumanReview>Orders are held, never cancelled automatically. The organiser decides each one; cancelled orders are refunded in full.</HumanReview>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Security
const SecurityView = ({ s, update, notify }: Ctx) => {
  const e = s.events[0];
  const att = forecastSales(e).attendance;
  const plan = useMemo(() => planGates(att, s.gates, s.totalStewards), [att, s.gates, s.totalStewards]);
  const current = s.gates.map((g) => ({ g, r: simulateGate(att, g.share, g.stewards) }));
  const applied = s.gates.every((g, i) => g.stewards === plan.gates[i].stewards);
  const apply = () => {
    update((x) => ({ ...x, gates: x.gates.map((g, i) => ({ ...g, stewards: plan.gates[i].stewards })) }), { actor: 'Security lead Fiifi', action: `Applied gate plan: ${plan.gates.map((g) => `${g.name} ${g.stewards}`).join(', ')}` });
    notify('success', 'Gate plan applied', plan.redirect ?? 'All gates under 10 minutes.');
  };
  const [scanCode, setScanCode] = useState(code('HBF', 3));
  const [gate, setGate] = useState(s.gates[0].name);
  const scan = (ev?: React.FormEvent, presented?: string) => {
    ev?.preventDefault();
    const c = (presented ?? scanCode).trim().toUpperCase();
    if (presented) setScanCode(presented);
    if (!c) return;
    const order = s.orders.find((o) => o.codes.includes(c));
    const used = s.scans.some((x) => x.code === c && x.result === 'Valid');
    const result = !order ? 'Unknown' as const : order.status !== 'Confirmed' ? 'Held order' as const : used ? 'Already used' as const : 'Valid' as const;
    update((x) => ({ ...x, scans: [...x.scans, { code: c, gate, result, at: new Date().toISOString() }] }), { actor: `Scanner ${gate}`, action: `${c}: ${result}` });
    result === 'Valid' ? notify('success', 'Valid ticket', `${c} admitted at ${gate}`) : notify('error', result === 'Already used' ? 'Ticket already used' : result === 'Held order' ? 'Order under review' : 'Unknown ticket', c);
  };
  const admitted = s.scans.filter((x) => x.result === 'Valid').length;
  return (
    <div className="demo-grid">
      <Panel title={`Arrivals forecast · ${e.title} (${att.toLocaleString()} expected)`} className="span-2" actions={<AiBadge kind="trained" />}>
        <BarChart label="Expected arrivals per 15 minutes" height={170} data={ARRIVAL_PROFILE.map((p, i) => ({ label: i % 4 === 0 ? slotLabel(i) : '', value: Math.round(att * p), color: '#4d8df7' }))} />
      </Panel>
      <Panel title={`Gate staffing (${s.totalStewards} stewards, 4 scans/min each)`} className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Gate</th><th>Share</th><th>Now</th><th>Peak wait now</th><th>Plan</th><th>Peak wait with plan</th></tr></thead>
          <tbody>{current.map(({ g, r }, i) => (
            <tr key={g.id}><td>{g.name}</td><td>{pct(g.share)}</td><td>{g.stewards}</td><td><span className="status-tag" style={{ ['--tone' as string]: r.peakWait > 10 ? '#ef4f6b' : r.peakWait > 5 ? '#f2a03d' : '#3fbf7f' }}>{r.peakWait.toFixed(0)} min{r.peakWait > 0.5 ? ` at ${slotLabel(r.peakSlot)}` : ''}</span></td>
              <td><b>{plan.gates[i].stewards}</b></td><td>{plan.gates[i].peakWait.toFixed(0)} min</td></tr>
          ))}</tbody>
        </table></div>
        {plan.redirect && <p className="alert alert--warn" style={{ marginTop: 8 }}><LuTriangleAlert aria-hidden="true" /> {plan.redirect}</p>}
        <button className="btn btn--primary" style={{ marginTop: 8 }} onClick={apply} disabled={applied}>{applied ? 'Plan applied' : 'Apply plan'}</button>
      </Panel>
      <Panel title="Scan ticket">
        <form className="form-stack" onSubmit={scan}>
          <label className="field"><span>Ticket code</span><input value={scanCode} onChange={(ev) => setScanCode(ev.target.value)} aria-label="Ticket code" /></label>
          <label className="field"><span>Gate</span><select value={gate} onChange={(ev) => setGate(ev.target.value)}>{s.gates.map((g) => <option key={g.id}>{g.name}</option>)}</select></label>
          <button className="btn btn--primary" type="submit"><LuScanLine aria-hidden="true" /> Scan</button>
        </form>
        <p className="muted small">Try {code('HBF', 3)} (already used), {code('HBF', 2)} (valid) or a code from your own purchase.</p>
        <CameraScan onCode={(c) => scan(undefined, c)} />
        <h4>Ticket wallet (attendees’ QR codes)</h4>
        <p className="small muted">Select a ticket to present its QR code to the scanner. The scanner reads the code inside the QR image.</p>
        <div className="qr-wallet" data-wallet>
          {s.orders.filter((o) => o.codes.length).flatMap((o) => o.codes.map((c) => ({ c, buyer: o.buyer }))).slice(-6).map(({ c, buyer }) => (
            <button key={c} className="qr-wallet__item" onClick={() => scan(undefined, c)} aria-label={`Present ticket ${c} (${buyer})`}><QrTicket code={c} size={72} /><span className="small">{buyer}</span></button>
          ))}
        </div>
      </Panel>
      <Panel title={`Recent scans · ${admitted} admitted`}>
        <ul className="list-rows">{s.scans.slice(-6).reverse().map((x, i) => <li key={i}><strong>{x.code}</strong><span>{x.gate}</span><span className="status-tag" style={{ ['--tone' as string]: x.result === 'Valid' ? '#3fbf7f' : '#ef4f6b' }}>{x.result}</span></li>)}</ul>
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ QR tickets
/** A real, scannable QR code (ISO 18004, level M) holding the ticket code. */
export const QrTicket = ({ code: c, size = 112 }: { code: string; size?: number }) => {
  const { d, size: n } = useMemo(() => qrPath(encodeQr(c)), [c]);
  return (
    <figure className="qr-ticket" data-qr={c}>
      <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} role="img" aria-label={`QR code for ticket ${c}`} shapeRendering="crispEdges">
        <rect width={n} height={n} fill="#fff" /><path d={d} fill="#000" />
      </svg>
      <figcaption className="ticket-code">{c}</figcaption>
    </figure>
  );
};

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
/** Camera scanning with the browser's built-in barcode detector (Chrome on Android, ChromeOS and macOS). */
const CameraScan = ({ onCode }: { onCode: (c: string) => void }) => {
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef(onCode);
  cb.current = onCode;
  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null, timer = 0, stopped = false;
    const D = (window as unknown as { BarcodeDetector: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    const det = new D({ formats: ['qr_code'] });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then((st) => {
      stream = st;
      if (stopped || !video.current) return;
      video.current.srcObject = st; void video.current.play();
      const tick = async () => {
        if (stopped || !video.current) return;
        try { const r = await det.detect(video.current); if (r[0]?.rawValue) { cb.current(r[0].rawValue); setOn(false); return; } } catch { /* keep trying */ }
        timer = window.setTimeout(tick, 300);
      };
      tick();
    }).catch(() => { setErr('Camera permission was refused or no camera is available.'); setOn(false); });
    return () => { stopped = true; window.clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [on]);
  if (!supported) return <p className="small muted">Camera scanning works where the browser has a built-in QR reader (Chrome on Android, ChromeOS or macOS). Here, use the code box or the ticket wallet.</p>;
  return (
    <div className="qr-camera">
      <button className="btn btn--ghost btn--sm" onClick={() => { setErr(''); setOn((v) => !v); }}>{on ? 'Stop camera' : 'Scan with camera'}</button>
      {on && <video ref={video} muted playsInline aria-label="Camera preview" />}
      {err && <p className="field-error small">{err}</p>}
    </div>
  );
};
