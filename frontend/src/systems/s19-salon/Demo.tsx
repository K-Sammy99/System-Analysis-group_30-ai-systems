import React, { useEffect, useMemo, useState } from 'react';
import { LuSparkles, LuScissors, LuStore, LuCheck, LuSend, LuCalendarPlus } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { modelCard } from '../model';
import { COLOURS, STYLES, SLOT_MODEL, USAGE, conflicts, discountFor, dueBack, freeSlots, matchStylists, portraitSvg, recolour, slotDemand, type Style } from './ai';
import { dayIso, seedSalon, type SalonState } from './seed';

type Ctx = { s: SalonState; update: ReturnType<typeof useDemoState<SalonState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const ghs = (n: number) => `GH₵ ${Math.round(n).toLocaleString()}`;
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const dayLabel = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 12 }, (_, i) => i + 8);
const MOMO = /^0(2[034]|5[0345]|59|27|57|26|56)\d{7}$/;
const festive = () => new Date().getMonth() === 11;
const key = (wd: number, h: number) => `${wd}-${h}`;

export default function SalonDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<SalonState>('19', seedSalon);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'client');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="19" title="Salon & Barbershop" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Bookings, discounts and stock restored.'); }}
      roles={[
        { id: 'client', label: 'Client', icon: <LuSparkles /> },
        { id: 'stylist', label: 'Stylist / barber', icon: <LuScissors /> },
        { id: 'owner', label: 'Salon owner', icon: <LuStore /> },
      ]}>
      {role === 'client' && <ClientView {...ctx} />}
      {role === 'stylist' && <StylistView {...ctx} />}
      {role === 'owner' && <OwnerView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Client
const Preview = () => {
  const [style, setStyle] = useState<Style>('Box braids');
  const [colour, setColour] = useState(COLOURS[1]);
  const [url, setUrl] = useState<string | null>(null);
  const [share, setShare] = useState(0);
  useEffect(() => { let on = true; recolour(portraitSvg(style), colour.hex).then((r) => { if (on) { setUrl(r.url); setShare(r.hairShare); } }).catch(() => setUrl(null)); return () => { on = false; }; }, [style, colour]);
  return (
    <Panel title="Preview a colour" actions={<AiBadge kind="rules" />}>
      <div className="chip-row">{STYLES.map((x) => <button key={x} className={`chip${x === style ? ' is-active' : ''}`} onClick={() => setStyle(x)}>{x}</button>)}</div>
      <div className="swatches">{COLOURS.map((c) => <button key={c.name} className={`swatch${c.name === colour.name ? ' is-active' : ''}`} style={{ background: c.hex }} onClick={() => setColour(c)} aria-label={`Colour ${c.name}`} aria-pressed={c.name === colour.name} />)}</div>
      <div className="preview-pair">
        <figure><img src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(portraitSvg(style))} alt={`${style}, natural colour`} width={150} height={165} /><figcaption>Before</figcaption></figure>
        <figure>{url ? <img src={url} alt={`${style} in ${colour.name}`} width={150} height={165} data-preview={colour.name} /> : <span className="muted">…</span>}<figcaption>{colour.name}</figcaption></figure>
      </div>
      <p className="model-card">Recoloured {Math.round(share * 100)}% of pixels (the hair mask), keeping each pixel’s brightness. Style shapes are templates; your own photo would need a hair-segmentation model.</p>
    </Panel>
  );
};

const ClientView = ({ s, update, notify }: Ctx) => {
  const [client, setClient] = useState('Adjoa Mensah');
  const [phone, setPhone] = useState('024 318 7765');
  const [svcId, setSvcId] = useState('braids');
  const svc = s.services.find((x) => x.id === svcId)!;
  const days = Array.from({ length: 7 }, (_, i) => dayIso(i + 1));
  const ranked = useMemo(() => matchStylists(svc, s.stylists, s.history, client, days, s.bookings), [svc, s.stylists, s.history, client, s.bookings]); // eslint-disable-line react-hooks/exhaustive-deps
  const [stId, setStId] = useState<string | null>(null);
  const st = ranked.find((r) => r.s.id === stId) ?? ranked[0];
  const [day, setDay] = useState(days[2]);
  const slots = st ? freeSlots(st.s, day, svc.minutes, s.bookings) : [];
  const wd = new Date(day + 'T12:00:00').getDay();
  const disc = (t: number) => (s.approved ? s.approved[key(wd, Math.floor(t / 60))] ?? 0 : 0);
  const [slot, setSlot] = useState<number | null>(null);
  const book = () => {
    if (!st || slot === null) { notify('error', 'Choose a time'); return; }
    if (client.trim().length < 3) { notify('error', 'Enter your name'); return; }
    if (!MOMO.test(phone.replace(/\s/g, ''))) { notify('error', 'Enter a valid Ghana phone number', 'e.g. 024 123 4567'); return; }
    const b = { client: client.trim(), stylist: st.s.id, service: svc.id, day, startMin: slot, endMin: slot + svc.minutes, discount: disc(slot) };
    if (conflicts(b, s.bookings)) { notify('error', 'That time was just taken', 'Please pick another slot.'); return; }
    update((x) => ({ ...x, bookings: [...x.bookings, { ...b, id: uid('BK'), status: 'Booked' }] }), { actor: client.trim(), action: `Booked ${svc.name} with ${st.s.name} on ${dayLabel(day)} ${hm(slot)}${b.discount ? ` (${b.discount}% off-peak)` : ''}` });
    notify('success', 'Booking confirmed', `${svc.name} · ${st.s.name} · ${dayLabel(day)} ${hm(slot)} · SMS sent (simulated)`);
    setSlot(null);
  };
  const mine = s.bookings.filter((b) => b.client === client.trim());
  return (
    <div className="demo-grid">
      <Preview />
      <Panel title="Book" actions={<AiBadge kind="rules" />}>
        <div className="form-row">
          <label className="field"><span>Your name</span><input value={client} onChange={(e) => setClient(e.target.value)} /></label>
          <label className="field"><span>Phone</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" /></label>
        </div>
        <label className="field"><span>Service</span><select value={svcId} onChange={(e) => { setSvcId(e.target.value); setStId(null); setSlot(null); }}>{s.services.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.minutes} min · {ghs(x.price)}</option>)}</select></label>
        <ul className="list-rows" style={{ marginTop: 8 }}>{ranked.map((r) => (
          <li key={r.s.id}><strong>{r.s.name} · ★ {r.s.rating}</strong><span className="small">{r.seen ? 'seen before · ' : ''}{r.first ? `free ${dayLabel(r.first.d)} ${hm(r.first.t!)}` : 'no free time this week'}</span>
            <button className="btn btn--sm btn--ghost" onClick={() => { setStId(r.s.id); setSlot(null); }}>{st?.s.id === r.s.id ? 'Chosen' : 'Choose'}</button></li>
        ))}</ul>
      </Panel>
      {st && (
        <Panel title={`Free times with ${st.s.name}`} className="span-2" actions={<AiBadge kind={s.approved ? 'trained' : 'rules'} />}>
          <div className="chip-row">{days.map((d) => <button key={d} className={`chip${d === day ? ' is-active' : ''}`} onClick={() => { setDay(d); setSlot(null); }}>{dayLabel(d)}</button>)}</div>
          {slots.length === 0 ? <p className="muted">No time long enough for {svc.name} on this day.</p> : (
            <div className="slot-grid">{slots.map((t) => { const d = disc(t); return (
              <button key={t} className={`slot${slot === t ? ' is-active' : ''}`} onClick={() => setSlot(t)}>{hm(t)}{d ? <small>−{d}%</small> : null}</button>
            ); })}</div>
          )}
          {!s.approved && <p className="small muted">Off-peak discounts appear once the owner approves them.</p>}
          {slot !== null && (
            <div className="quote-box" style={{ marginTop: 10 }}>
              <div><span>{svc.name} · {dayLabel(day)} {hm(slot)}–{hm(slot + svc.minutes)}</span><b>{ghs(svc.price)}</b></div>
              {disc(slot) > 0 && <div><span>Off-peak discount</span><b>−{disc(slot)}%</b></div>}
              <div className="quote-box__total"><span>To pay at the salon</span><b>{ghs(svc.price * (1 - disc(slot) / 100))}</b></div>
              <button className="btn btn--primary" onClick={book}><LuCalendarPlus aria-hidden="true" /> Confirm booking</button>
            </div>
          )}
          {mine.length > 0 && <ul className="list-rows" style={{ marginTop: 10 }}>{mine.map((b) => <li key={b.id}><strong>{s.services.find((x) => x.id === b.service)!.name}</strong><span>{dayLabel(b.day)} {hm(b.startMin)} · {s.stylists.find((x) => x.id === b.stylist)!.name}{b.discount ? ` · −${b.discount}%` : ''}</span><span className="status-tag" style={{ ['--tone' as string]: b.status === 'Done' ? '#3fbf7f' : '#4d8df7' }}>{b.status}</span></li>)}</ul>}
        </Panel>
      )}
    </div>
  );
};

// ------------------------------------------------------------------ Stylist
const StylistView = ({ s, update, notify }: Ctx) => {
  const [stId, setStId] = useState('S1');
  const days = Array.from({ length: 7 }, (_, i) => dayIso(i + 1));
  const [day, setDay] = useState(days[0]);
  const list = s.bookings.filter((b) => b.stylist === stId && b.day === day).sort((a, b) => a.startMin - b.startMin);
  const [note, setNote] = useState<Record<string, string>>({});
  const done = (id: string) => {
    const b = s.bookings.find((x) => x.id === id)!;
    const n = (note[id] ?? '').trim();
    update((x) => ({
      ...x, bookings: x.bookings.map((y) => (y.id === id ? { ...y, status: 'Done' } : y)),
      history: { ...x.history, [b.client]: [...new Set([...(x.history[b.client] ?? []), b.stylist])] },
      visits: { ...x.visits, [b.client]: { service: s.services.find((v) => v.id === b.service)!.name, dates: [...(x.visits[b.client]?.dates ?? []), b.day] } },
      notes: n ? { ...x.notes, [b.client]: n } : x.notes,
      stock: Object.fromEntries(Object.entries(x.stock).map(([p, q]) => [p, +(q - (USAGE[b.service]?.find((u) => u.product === p)?.qty ?? 0)).toFixed(2)])),
    }), { actor: `Stylist ${s.stylists.find((x) => x.id === stId)!.name}`, action: `Completed ${s.services.find((v) => v.id === b.service)!.name} for ${b.client}${n ? ` — ${n}` : ''}` });
    notify('success', 'Service recorded', 'History, products and rebooking date updated.');
  };
  return (
    <div className="demo-grid">
      <Panel title="My day" className="span-2">
        <div className="form-row">
          <label className="field"><span>Stylist</span><select value={stId} onChange={(e) => setStId(e.target.value)}>{s.stylists.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.skills.join(', ')})</option>)}</select></label>
          <label className="field"><span>Day</span><select value={day} onChange={(e) => setDay(e.target.value)}>{days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}</select></label>
        </div>
        {list.length === 0 ? <p className="muted">No bookings.</p> : (
          <ul className="timeline">{list.map((b) => (
            <li key={b.id} className={b.status === 'Done' ? 'is-done' : ''}>
              <span className="timeline__time">{hm(b.startMin)}–{hm(b.endMin)}</span>
              <div><strong>{s.services.find((v) => v.id === b.service)!.name} · {b.client}</strong>{s.notes[b.client] && <span className="small muted">Note: {s.notes[b.client]}</span>}
                {b.status === 'Booked' ? <span className="btn-row"><input className="inline-input" placeholder="Note for next visit (optional)" value={note[b.id] ?? ''} onChange={(e) => setNote({ ...note, [b.id]: e.target.value })} /><button className="btn btn--sm btn--primary" onClick={() => done(b.id)}><LuCheck aria-hidden="true" /> Mark done</button></span> : <span className="status-tag" style={{ ['--tone' as string]: '#3fbf7f' }}>Done</span>}</div>
            </li>
          ))}</ul>
        )}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Owner
const OwnerView = ({ s, update, notify }: Ctx) => {
  const table = useMemo(() => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].flatMap((wd) => HOURS.map((h) => { const u = slotDemand(wd, h, false, festive()); return [key(wd, h), { u, d: discountFor(u) }]; }))), []);
  const approve = () => {
    update((x) => ({ ...x, approved: Object.fromEntries(Object.entries(table).map(([k, v]) => [k, v.d])) }), { actor: 'Owner Akos Nyarko', action: `Approved off-peak discounts for ${Object.values(table).filter((v) => v.d > 0).length} hourly slots` });
    notify('success', 'Discounts approved', 'They now appear on matching booking slots.');
  };
  const due = dueBack(s.visits).filter((x) => x.overdue >= -3);
  const remind = (c: string) => { update((x) => ({ ...x, reminded: [...x.reminded, c] }), { actor: 'Owner Akos Nyarko', action: `Rebooking reminder sent to ${c} (simulated SMS)` }); notify('success', 'Reminder sent', c); };
  const upcoming = s.bookings.filter((b) => b.status === 'Booked');
  const need: Record<string, number> = {};
  upcoming.forEach((b) => (USAGE[b.service] ?? []).forEach((u) => { need[u.product] = (need[u.product] ?? 0) + u.qty; }));
  const reorder = Object.entries(s.stock).map(([p, q]) => ({ p, q, n: +(need[p] ?? 0).toFixed(2), short: (need[p] ?? 0) * 1.5 > q }));
  const revenue = upcoming.reduce((t, b) => t + s.services.find((v) => v.id === b.service)!.price * (1 - b.discount / 100), 0);
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Upcoming bookings" value={upcoming.length} />
        <Kpi label="Booked revenue" value={ghs(revenue)} />
        <Kpi label="Clients due back" value={due.length} tone="#f2a03d" />
        <Kpi label="Discounts" value={s.approved ? 'Approved' : 'Awaiting approval'} tone={s.approved ? '#3fbf7f' : '#f2a03d'} />
      </div>
      <Panel title="Forecast busy-ness & off-peak discounts" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="table-wrap"><table className="heat">
          <thead><tr><th />{HOURS.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{[1, 2, 3, 4, 5, 6, 0].map((wd) => <tr key={wd}><th>{DAYS[wd]}</th>{HOURS.map((h) => { const c = table[key(wd, h)]; return <td key={h} style={{ background: `color-mix(in srgb, #d47bea ${Math.round(c.u * 100)}%, transparent)` }} title={`${Math.round(c.u * 100)}% busy`}>{c.d ? `−${c.d}%` : ''}</td>; })}</tr>)}</tbody>
        </table></div>
        <p className="model-card">{modelCard(SLOT_MODEL)} · under 40% busy → 20% off; under 55% → 10% off.</p>
        <button className="btn btn--primary" onClick={approve} disabled={!!s.approved}>{s.approved ? 'Discounts approved' : 'Approve discount table'}</button>
        <HumanReview>No discount reaches clients until the owner approves it; discounts depend only on the time slot.</HumanReview>
      </Panel>
      <Panel title="Clients due back" actions={<AiBadge kind="rules" />}>
        <ul className="list-rows">{due.map((d) => (
          <li key={d.client} className="list-rows__block"><strong>{d.client} · {d.service}</strong><span className="small">usually every {d.intervalDays} days · {d.overdue > 0 ? `${d.overdue} days overdue` : `due ${d.next}`}</span>
            {s.reminded.includes(d.client) ? <span className="status-tag" style={{ ['--tone' as string]: '#3fbf7f' }}>Reminded</span> : <button className="btn btn--sm btn--ghost" onClick={() => remind(d.client)}><LuSend aria-hidden="true" /> Send reminder</button>}</li>
        ))}</ul>
      </Panel>
      <Panel title="Products for upcoming bookings" actions={<AiBadge kind="rules" />}>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Product</th><th>Stock</th><th>Needed</th><th /></tr></thead>
          <tbody>{reorder.map((r) => <tr key={r.p}><td>{r.p}</td><td>{r.q}</td><td>{r.n}</td><td>{r.short ? <span className="status-tag" style={{ ['--tone' as string]: '#ef4f6b' }}>Reorder</span> : ''}</td></tr>)}</tbody>
        </table></div>
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
