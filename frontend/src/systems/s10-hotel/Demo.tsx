import React, { useMemo, useState } from 'react';
import { LuBedDouble, LuConciergeBell, LuChartLine, LuCheck, LuSend, LuSparkles, LuTriangleAlert, LuLogIn } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { OCC_MODEL, forecastDay, prioritise, recommendRate, routeRequest } from './ai';
import { seedHotel, type HotelState } from './seed';

type Ctx = { s: HotelState; update: ReturnType<typeof useDemoState<HotelState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const ghs = (n: number) => `GH₵ ${n.toLocaleString()}`;
const dayLabel = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const published = (s: HotelState, date: string, typeId: string) => s.approved[`${date}|${typeId}`] ?? s.types.find((t) => t.id === typeId)!.base;
const MOMO = /^0(2[034]|5[0345]|59|27|57|26|56)\d{7}$/;

export default function HotelDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<HotelState>('10', seedHotel);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'guest');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="10" title="Intelligent Hotel" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Rooms, bookings and rates restored.'); }}
      roles={[
        { id: 'guest', label: 'Guest', icon: <LuBedDouble /> },
        { id: 'staff', label: 'Front desk & housekeeping', icon: <LuConciergeBell /> },
        { id: 'manager', label: 'Revenue manager', icon: <LuChartLine /> },
      ]}>
      {role === 'guest' && <GuestView {...ctx} />}
      {role === 'staff' && <StaffView {...ctx} />}
      {role === 'manager' && <ManagerView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Guest
const SAMPLES = ['The AC is leaking water onto the floor', 'Can I get breakfast in my room?', 'I need a taxi to the airport at 6am', 'Please change the bed sheets and bring towels'];

const GuestView = ({ s, update, notify }: Ctx) => {
  const [type, setType] = useState('DLX');
  const [date, setDate] = useState(s.days[8]?.date ?? s.days[0].date);
  const [nights, setNights] = useState(2);
  const [name, setName] = useState('Esi Quaye');
  const [phone, setPhone] = useState('024 555 0192');
  const [done, setDone] = useState<string | null>(null);
  const idx = s.days.findIndex((d) => d.date === date);
  const stay = s.days.slice(idx, idx + nights);
  const total = stay.reduce((a, d) => a + published(s, d.date, type), 0);
  const deposit = stay.length ? published(s, stay[0].date, type) : 0;
  const book = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) { notify('error', 'Enter your full name'); return; }
    if (!MOMO.test(phone.replace(/\s/g, ''))) { notify('error', 'Enter a valid Ghana mobile-money number', 'e.g. 024 123 4567'); return; }
    if (stay.length < nights) { notify('error', 'Dates outside the booking window'); return; }
    const t = s.types.find((x) => x.id === type)!;
    const id = uid('BK');
    update((st) => ({
      ...st,
      bookings: [...st.bookings, { id, guest: name.trim(), phone, type, date, nights, total, deposit, status: 'Confirmed' }],
      days: st.days.map((d, i) => (i >= idx && i < idx + nights ? { ...d, shareBooked: Math.min(1, +(d.shareBooked + 1 / 24).toFixed(3)) } : d)),
    }), { actor: `Guest ${name.trim()}`, action: `Booked ${t.name} ${dayLabel(date)} × ${nights}; deposit ${ghs(deposit)} paid by MoMo (simulated)` });
    setDone(id);
    notify('success', 'Booking confirmed', `Deposit ${ghs(deposit)} received (simulated MoMo).`);
  };
  const [room, setRoom] = useState(s.rooms.find((r) => r.status === 'Occupied')?.no ?? '101');
  const [text, setText] = useState(SAMPLES[0]);
  const preview = useMemo(() => (text.trim().length >= 3 ? routeRequest(text) : null), [text]);
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview) { notify('error', 'Describe what you need'); return; }
    update((st) => ({ ...st, requests: [...st.requests, { id: uid('SR'), room, text: text.trim(), dept: preview.dept, urgent: preview.urgent, targetMin: preview.targetMin, status: 'Open', at: new Date().toISOString() }] }),
      { actor: `Guest, room ${room}`, action: `Request routed to ${preview.dept}${preview.urgent ? ' (urgent)' : ''}: “${text.trim()}”` });
    notify('success', 'Request sent', preview.reply);
  };
  return (
    <div className="demo-grid">
      <Panel title="Book a room · Coastline Business Hotel" className="span-2">
        <form className="form-grid" onSubmit={book}>
          <label className="field"><span>Room type</span><select value={type} onChange={(e) => setType(e.target.value)}>{s.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label className="field"><span>Check-in</span><select value={date} onChange={(e) => setDate(e.target.value)}>{s.days.slice(0, 12).map((d) => <option key={d.date} value={d.date}>{dayLabel(d.date)}{d.event ? ' · event' : ''}</option>)}</select></label>
          <label className="field"><span>Nights</span><select value={nights} onChange={(e) => setNights(Number(e.target.value))}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
          <label className="field"><span>Full name</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>MoMo number</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" /></label>
          <div className="quote-box">
            {stay.map((d) => <div key={d.date}><span>{dayLabel(d.date)}{d.event ? ` · ${d.event}` : ''}</span><b>{ghs(published(s, d.date, type))}</b></div>)}
            <div className="quote-box__total"><span>Total</span><b>{ghs(total)}</b></div>
            <div><span>Deposit now (first night)</span><b>{ghs(deposit)}</b></div>
            <button className="btn btn--primary" type="submit">Pay deposit with MoMo</button>
          </div>
        </form>
        {done && <p className="alert alert--ok"><LuCheck aria-hidden="true" /> Booking {done} confirmed. Payment is simulated; no money moves in this demo.</p>}
      </Panel>
      <Panel title="During your stay: ask for anything" className="span-2" actions={<AiBadge kind="rules" />}>
        <form className="form-stack" onSubmit={send}>
          <label className="field"><span>Room</span><select value={room} onChange={(e) => setRoom(e.target.value)}>{s.rooms.filter((r) => r.status === 'Occupied').map((r) => <option key={r.no}>{r.no}</option>)}</select></label>
          <div className="chip-row" role="group" aria-label="Example requests">{SAMPLES.map((x) => <button type="button" key={x} className={`chip${x === text ? ' is-active' : ''}`} onClick={() => setText(x)}>{x}</button>)}</div>
          <label className="field"><span>Your request</span><textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} /></label>
          {preview && (
            <div className="route-preview" aria-live="polite">
              <span className="status-tag" style={{ ['--tone' as string]: preview.urgent ? '#ef4f6b' : '#4d8df7' }}>{preview.dept}{preview.urgent ? ' · URGENT' : ''}</span>
              <span className="small">matched: {preview.hits.concat(preview.urgentHits).join(', ') || 'no keywords (sent to front desk)'} · confidence {pct(preview.confidence)} · target {preview.targetMin} min</span>
            </div>
          )}
          <button className="btn btn--primary" type="submit"><LuSend aria-hidden="true" /> Send request</button>
        </form>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Staff
const STATUS_TONE: Record<string, string> = { Occupied: '#4d8df7', Dirty: '#ef4f6b', Clean: '#f2a03d', Inspected: '#3fbf7f' };
const NEXT: Record<string, HotelStateRoomStatus> = { Occupied: 'Dirty', Dirty: 'Clean', Clean: 'Inspected', Inspected: 'Inspected' };
type HotelStateRoomStatus = HotelState['rooms'][number]['status'];

const StaffView = ({ s, update, notify }: Ctx) => {
  const plan = prioritise(s.rooms, s.arrivals, s.attendants);
  const setStatus = (no: string, status: HotelStateRoomStatus, actor = 'Housekeeping') => {
    update((st) => ({ ...st, rooms: st.rooms.map((r) => (r.no === no ? { ...r, status, checkout: status === 'Dirty' ? true : r.checkout } : r)) }), { actor, action: `Room ${no} → ${status}` });
  };
  const checkIn = (id: string) => {
    const a = s.arrivals.find((x) => x.id === id)!;
    const room = s.rooms.find((r) => r.type === a.type && r.status === 'Inspected') ?? s.rooms.find((r) => r.type === a.type && r.status === 'Clean');
    const tname = s.types.find((t) => t.id === a.type)!.name;
    if (!room) { notify('error', `No clean ${tname} room`, 'Clean the top room on the priority list first.'); return; }
    update((st) => ({ ...st, rooms: st.rooms.map((r) => (r.no === room.no ? { ...r, status: 'Occupied' } : r)), arrivals: st.arrivals.map((x) => (x.id === id ? { ...x, checkedIn: true, room: room.no } : x)) }),
      { actor: 'Front desk Kofi', action: `Checked in ${a.guest} to room ${room.no}${room.status === 'Clean' ? ' (not yet inspected)' : ''}` });
    notify('success', `${a.guest} checked in`, `Room ${room.no}`);
  };
  const doneReq = (id: string) => update((st) => ({ ...st, requests: st.requests.map((r) => (r.id === id ? { ...r, status: 'Done' } : r)) }), { actor: 'Staff', action: `Completed request ${id}` });
  const open = s.requests.filter((r) => r.status === 'Open').sort((a, b) => Number(b.urgent) - Number(a.urgent));
  return (
    <div className="demo-grid">
      <Panel title="Today’s arrivals">
        <ul className="list-rows">{s.arrivals.map((a) => (
          <li key={a.id}><strong>{a.guest}{a.vip ? ' · VIP' : ''}</strong><span className="small">{s.types.find((t) => t.id === a.type)!.name} · ETA {a.etaH}:00</span>
            {a.checkedIn ? <span className="status-tag" style={{ ['--tone' as string]: '#3fbf7f' }}>Room {a.room}</span> : <button className="btn btn--sm btn--primary" onClick={() => checkIn(a.id)}><LuLogIn aria-hidden="true" /> Check in</button>}</li>
        ))}</ul>
      </Panel>
      <Panel title="Cleaning priority" actions={<AiBadge kind="rules" />}>
        {plan.length === 0 ? <p className="muted">All rooms clean.</p> : (
          <ol className="seq seq--single">{plan.map((p) => (
            <li key={p.room.no}><b>Room {p.room.no}</b> · {p.why} · {p.attendant}, ready ≈ {p.ready}
              <button className="btn btn--sm btn--ghost" onClick={() => setStatus(p.room.no, 'Clean')} aria-label={`Mark room ${p.room.no} clean`}><LuSparkles aria-hidden="true" /> Clean</button></li>
          ))}</ol>
        )}
        <p className="muted small">Rooms needed by arrivals with no clean room of their type come first; VIPs and earlier arrivals break ties.</p>
      </Panel>
      <Panel title="Room board (click to advance status)" className="span-2">
        <div className="room-board">{s.rooms.map((r) => (
          <button key={r.no} className="room-tile" style={{ ['--tone' as string]: STATUS_TONE[r.status] }} onClick={() => setStatus(r.no, NEXT[r.status])} aria-label={`Room ${r.no}, ${r.status}. Advance status`}>
            <b>{r.no}</b><small>{r.type}</small><span>{r.status}</span>
          </button>
        ))}</div>
        <p className="legend small">{Object.entries(STATUS_TONE).map(([k, v]) => <span key={k}><i style={{ background: v }} />{k}</span>)}</p>
      </Panel>
      <Panel title={`Guest requests (${open.length} open)`} className="span-2" actions={<AiBadge kind="rules" />}>
        {open.length === 0 ? <p className="muted">No open requests.</p> : (
          <ul className="list-rows">{open.map((r) => (
            <li key={r.id}><strong>{r.urgent && <LuTriangleAlert aria-label="Urgent" />} Room {r.room} · {r.dept}</strong><span className="small">“{r.text}” · target {r.targetMin} min</span>
              <button className="btn btn--sm btn--ghost" onClick={() => doneReq(r.id)}><LuCheck aria-hidden="true" /> Done</button></li>
          ))}</ul>
        )}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Manager
const ManagerView = ({ s, update, notify }: Ctx) => {
  const [typeId, setTypeId] = useState('DLX');
  const t = s.types.find((x) => x.id === typeId)!;
  const rows = s.days.map((d) => { const f = forecastDay(d); return { d, f, rec: recommendRate(t, f.occ), pub: s.approved[`${d.date}|${t.id}`] }; });
  const approve = (dates: string[]) => {
    update((st) => {
      const approved = { ...st.approved };
      dates.forEach((date) => { const d = st.days.find((x) => x.date === date)!; approved[`${date}|${t.id}`] = recommendRate(t, forecastDay(d).occ).rate; });
      return { ...st, approved };
    }, { actor: 'Revenue Manager Adwoa', action: `Approved ${dates.length} ${t.name} rate(s)` });
    notify('success', `${dates.length} rate(s) published`, `${t.name}`);
  };
  const pending = rows.filter((r) => r.pub !== r.rec.rate).map((r) => r.d.date);
  const tonight = rows[0];
  const sold = s.days[0].shareBooked * 24;
  const adr = s.types.reduce((a, x) => a + published(s, s.days[0].date, x.id) * x.rooms, 0) / 24;
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Tonight booked" value={pct(s.days[0].shareBooked)} note={`${Math.round(sold)} of 24 rooms`} />
        <Kpi label="Tonight forecast" value={pct(tonight.f.occ)} tone="#4d8df7" note={`range ${pct(tonight.f.low)}–${pct(tonight.f.high)}`} />
        <Kpi label="ADR (published mix)" value={ghs(Math.round(adr))} />
        <Kpi label="RevPAR (forecast)" value={ghs(Math.round(adr * tonight.f.occ))} tone="#3fbf7f" note="ADR × occupancy" />
      </div>
      <Panel title="14-day occupancy forecast" className="span-2" actions={<AiBadge kind="trained" />}>
        <BarChart label="Forecast occupancy by day" unit="%" height={190} data={rows.map((r) => ({ label: dayLabel(r.d.date).slice(0, 6), value: Math.round(r.f.occ * 100), color: r.f.occ >= 0.85 ? '#ef4f6b' : r.f.occ >= 0.7 ? '#f2a03d' : r.f.occ < 0.5 ? '#8a9bb0' : '#4d8df7' }))} />
        <p className="model-card">{modelCard(OCC_MODEL)} · biggest driver tonight: {humanise(tonight.f.parts[0].feature)}</p>
      </Panel>
      <Panel title="Rate recommendations" className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="btn-row" style={{ marginBottom: 8 }}>
          <label className="field field--inline"><span>Room type</span><select value={typeId} onChange={(e) => setTypeId(e.target.value)}>{s.types.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <span className="small">base {ghs(t.base)} · floor {ghs(t.floor)} · ceiling {ghs(t.ceiling)}</span>
          <button className="btn btn--primary btn--sm" disabled={!pending.length} onClick={() => approve(pending)}>Approve all ({pending.length})</button>
        </div>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Date</th><th>Booked</th><th>Forecast</th><th>Recommended</th><th>Reason</th><th>Published</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.d.date}><td>{dayLabel(r.d.date)}{r.d.event ? ' ★' : ''}</td><td>{pct(r.d.shareBooked)}</td><td>{pct(r.f.occ)} <small>({pct(r.f.low)}–{pct(r.f.high)})</small></td>
              <td><b>{ghs(r.rec.rate)}</b></td><td className="small">{r.rec.reason}</td><td>{ghs(r.pub ?? t.base)}</td>
              <td>{r.pub === r.rec.rate ? <LuCheck aria-label="Published" /> : <button className="btn btn--sm btn--ghost" onClick={() => approve([r.d.date])}>Approve</button>}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="muted small">★ Takoradi Harbour Festival. Guests see the published rate; unapproved days stay at base.</p>
        <HumanReview>No price reaches guests until the revenue manager approves it, and every rate is clamped to the floor and ceiling.</HumanReview>
      </Panel>
      <Panel title="Recent bookings">{s.bookings.length === 0 ? <p className="muted">No new bookings yet. Book as a guest.</p> : <ul className="list-rows">{s.bookings.slice().reverse().map((b) => <li key={b.id}><strong>{b.guest}</strong><span className="small">{s.types.find((x) => x.id === b.type)!.name} · {dayLabel(b.date)} × {b.nights} · {ghs(b.total)}</span></li>)}</ul>}</Panel>
      <Panel title="Activity log"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
