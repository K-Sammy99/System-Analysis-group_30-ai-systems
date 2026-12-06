import React, { useEffect, useMemo, useState } from 'react';
import { LuMap, LuTruck, LuPackageSearch, LuGauge, LuRoute, LuCheck, LuPlay, LuWrench, LuFuel, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { DEPOT, ETA_MODEL, km, maintenanceRisk, optimiseRoute, predictEta, routeKm, safetyScore, type Pt } from './ai';
import { seedLogistics, type LogisticsState, type Order, type Trip } from './seed';

type Ctx = { s: LogisticsState; update: ReturnType<typeof useDemoState<LogisticsState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const tone = (b: string) => (b === 'High' ? '#ef4f6b' : b === 'Medium' ? '#f2a03d' : '#3fbf7f');
const clock = (minFromNow: number) => new Date(Date.now() + minFromNow * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function LogisticsDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<LogisticsState>('03', seedLogistics);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'dispatcher');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="03" title="Fleet & Logistics" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Orders, trips and telemetry restored.'); }}
      roles={[
        { id: 'dispatcher', label: 'Dispatcher', icon: <LuMap /> },
        { id: 'driver', label: 'Driver', icon: <LuTruck /> },
        { id: 'customer', label: 'Customer tracking', icon: <LuPackageSearch /> },
        { id: 'fleet', label: 'Fleet manager', icon: <LuGauge /> },
      ]}>
      {role === 'dispatcher' && <DispatcherView {...ctx} />}
      {role === 'driver' && <DriverView {...ctx} />}
      {role === 'customer' && <CustomerView {...ctx} />}
      {role === 'fleet' && <FleetView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Map
const RouteMap = ({ stops, entered, optimised, truckAt, delivered }: { stops: Pt[]; entered?: Pt[]; optimised?: Pt[]; truckAt?: { x: number; y: number } | null; delivered?: Set<string> }) => {
  const all = [DEPOT, ...stops];
  const W = 620, H = 380, pad = 36;
  const minLat = Math.min(...all.map((p) => p.lat)), maxLat = Math.max(...all.map((p) => p.lat));
  const minLng = Math.min(...all.map((p) => p.lng)), maxLng = Math.max(...all.map((p) => p.lng));
  const X = (p: { lng: number }) => pad + ((p.lng - minLng) / (maxLng - minLng || 1)) * (W - 2 * pad);
  const Y = (p: { lat: number }) => H - pad - ((p.lat - minLat) / (maxLat - minLat || 1)) * (H - 2 * pad);
  const line = (r: Pt[]) => [DEPOT, ...r, DEPOT].map((p, i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)},${Y(p).toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="route-map" role="img" aria-label="Route map of Kumasi deliveries">
      <defs><pattern id="mapgrid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="var(--border)" /></pattern></defs>
      <rect width={W} height={H} fill="url(#mapgrid)" rx="12" />
      {entered && <path d={line(entered)} fill="none" stroke="var(--text-faint)" strokeWidth="1.5" strokeDasharray="5 5" />}
      {optimised && <path d={line(optimised)} fill="none" stroke="var(--accent)" strokeWidth="3" className="route-line" />}
      <g>
        <rect x={X(DEPOT) - 9} y={Y(DEPOT) - 9} width="18" height="18" rx="4" fill="var(--text)" />
        <text x={X(DEPOT) + 13} y={Y(DEPOT) + 4} className="map-label">Depot</text>
      </g>
      {stops.map((p) => {
        const idx = optimised ? optimised.findIndex((q) => q.id === p.id) + 1 : 0;
        const done = delivered?.has(p.id);
        return (
          <g key={p.id}>
            <circle cx={X(p)} cy={Y(p)} r="11" fill={done ? '#3fbf7f' : 'var(--surface)'} stroke={done ? '#3fbf7f' : 'var(--accent)'} strokeWidth="2" />
            <text x={X(p)} y={Y(p) + 4} textAnchor="middle" className="map-num" fill={done ? '#fff' : 'var(--text)'}>{idx || '•'}</text>
            <text x={X(p) > W - 150 ? X(p) - 15 : X(p) + 15} y={Y(p) + 4} textAnchor={X(p) > W - 150 ? 'end' : 'start'} className="map-label">{p.name}</text>
          </g>
        );
      })}
      {truckAt && <g className="truck-marker" style={{ transform: `translate(${truckAt.x}px, ${truckAt.y}px)` }}><circle r="9" fill="#f2a03d" stroke="#fff" strokeWidth="2" /></g>}
      <g transform={`translate(${pad}, ${H - 12})`} className="map-legend">
        <line x1="0" y1="-4" x2="24" y2="-4" stroke="var(--accent)" strokeWidth="3" /><text x="30" y="0">optimised route</text>
        {entered && <><line x1="140" y1="-4" x2="164" y2="-4" stroke="var(--text-faint)" strokeDasharray="5 5" strokeWidth="1.5" /><text x="170" y="0">order entered</text></>}
      </g>
    </svg>
  );
};
const projector = (stops: Pt[]) => {
  const all = [DEPOT, ...stops];
  const W = 620, H = 380, pad = 36;
  const minLat = Math.min(...all.map((p) => p.lat)), maxLat = Math.max(...all.map((p) => p.lat));
  const minLng = Math.min(...all.map((p) => p.lng)), maxLng = Math.max(...all.map((p) => p.lng));
  return (p: { lat: number; lng: number }) => ({ x: pad + ((p.lng - minLng) / (maxLng - minLng || 1)) * (W - 2 * pad), y: H - pad - ((p.lat - minLat) / (maxLat - minLat || 1)) * (H - 2 * pad) });
};

// ------------------------------------------------------------------ Dispatcher
const DispatcherView = ({ s, update, notify }: Ctx) => {
  const pending = s.orders.filter((o) => o.status === 'Pending');
  const [picked, setPicked] = useState<string[]>(pending.map((o) => o.id));
  const [vehicleId, setVehicleId] = useState('V1');
  const [driverId, setDriverId] = useState('D1');
  const [plan, setPlan] = useState<null | ReturnType<typeof optimiseRoute> & { entered: Order[]; enteredKm: number }>(null);
  const active = s.trips.find((t) => !t.stopIds.every((id) => s.orders.find((o) => o.id === id)?.status === 'Delivered'));
  const vehicle = s.vehicles.find((v) => v.id === vehicleId)!;
  const weight = s.orders.filter((o) => picked.includes(o.id)).reduce((t, o) => t + o.weightKg, 0);

  const optimise = () => {
    const entered = s.orders.filter((o) => picked.includes(o.id));
    if (entered.length < 2) { notify('error', 'Select at least two orders'); return; }
    if (weight > vehicle.capacityKg) { notify('error', 'Over capacity', `${weight} kg exceeds ${vehicle.plate} capacity of ${vehicle.capacityKg} kg.`); return; }
    const r = optimiseRoute(entered);
    setPlan({ ...r, entered, enteredKm: routeKm(entered) });
  };
  const create = () => {
    if (!plan) return;
    const trip: Trip = { id: uid('TR'), vehicleId, driverId, stopIds: plan.route.map((p) => p.id), enteredKm: plan.enteredKm, plannedKm: plan.km, started: false, progress: 0 };
    update((st) => ({ ...st, trips: [...st.trips, trip], orders: st.orders.map((o) => (trip.stopIds.includes(o.id) ? { ...o, status: 'Out for delivery', tripId: trip.id } : o)) }),
      { actor: 'Dispatcher Esi', action: `Created trip ${trip.id}: ${trip.stopIds.length} stops, ${plan.km.toFixed(1)} km (saved ${(plan.enteredKm - plan.km).toFixed(1)} km)` });
    notify('success', 'Trip dispatched', `Sent to ${s.drivers.find((d) => d.id === driverId)?.name}'s app.`);
    setPlan(null); setPicked([]);
  };
  const saved = plan ? plan.enteredKm - plan.km : 0;
  const shownStops = plan ? plan.entered : active ? active.stopIds.map((id) => s.orders.find((o) => o.id === id)!) : s.orders.filter((o) => picked.includes(o.id));
  const activeRoute = active ? active.stopIds.map((id) => s.orders.find((o) => o.id === id)!) : undefined;
  const delivered = new Set(s.orders.filter((o) => o.status === 'Delivered').map((o) => o.id));
  const proj = projector(shownStops);
  const truck = active ? (active.progress === 0 ? proj(DEPOT) : proj(activeRoute![Math.min(active.progress, activeRoute!.length) - 1])) : null;

  return (
    <div className="demo-grid">
      <Panel title="Today’s orders" actions={<span className="muted small">{weight} kg selected · {vehicle.plate} carries {vehicle.capacityKg} kg</span>}>
        {pending.length === 0 && !plan ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>All orders are assigned. Reset the demo to plan again.</p></div> : (
          <ul className="check-list">{pending.map((o) => (
            <li key={o.id}><label className="check"><input type="checkbox" checked={picked.includes(o.id)} onChange={() => { setPicked((p) => (p.includes(o.id) ? p.filter((x) => x !== o.id) : [...p, o.id])); setPlan(null); }} /> <b>{o.name}</b> <span className="muted">{o.tracking} · {o.weightKg} kg</span></label></li>
          ))}</ul>
        )}
        <div className="form-row">
          <label className="field"><span>Vehicle</span><select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>{s.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} · {v.model}</option>)}</select></label>
          <label className="field"><span>Driver</span><select value={driverId} onChange={(e) => setDriverId(e.target.value)}>{s.drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        </div>
        {maintenanceRisk(vehicle.telemetry, s.vehicles.map((v) => v.telemetry)).band === 'High' && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> {vehicle.plate} has a high maintenance risk. Consider another vehicle.</p>}
        {safetyScore(s.drivers.find((d) => d.id === driverId)!).rest && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> {s.drivers.find((d) => d.id === driverId)!.name} is due a rest break.</p>}
        <div className="btn-row">
          <button className="btn btn--primary" onClick={optimise} disabled={!pending.length}><LuRoute aria-hidden="true" /> Optimise route</button>
          {plan && <button className="btn btn--primary" onClick={create}><LuCheck aria-hidden="true" /> Dispatch trip</button>}
        </div>
        {plan && (
          <div className="risk">
            <div className="risk__row"><span>Order entered</span><strong>{plan.enteredKm.toFixed(1)} km</strong></div>
            <div className="risk__row"><span>Optimised (NN + 2-opt, {plan.swaps} improvements)</span><strong>{plan.km.toFixed(1)} km</strong></div>
            <div className="risk__row"><span>Saved</span><strong style={{ color: '#3fbf7f' }}>{saved.toFixed(1)} km ({Math.round((saved / plan.enteredKm) * 100)}%) · ≈ {(saved * 0.27).toFixed(1)} L diesel</strong></div>
            <ol className="seq">{plan.route.map((p) => <li key={p.id}>{p.name}</li>)}</ol>
          </div>
        )}
      </Panel>
      <Panel title={active && !plan ? `Live trip ${active.id}` : 'Route map'} actions={<AiBadge kind="rules" />}>
        <RouteMap stops={shownStops} entered={plan ? plan.entered : undefined} optimised={plan ? plan.route : activeRoute} truckAt={plan ? null : truck} delivered={delivered} />
        {active && !plan && <p className="muted small">{active.progress} of {active.stopIds.length} stops delivered. Drive to the next stop from the Driver view.</p>}
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Driver
const DriverView = ({ s, update, notify }: Ctx) => {
  const trip = s.trips.find((t) => t.progress < t.stopIds.length);
  const [moving, setMoving] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [litres, setLitres] = useState('');
  const driver = s.drivers.find((d) => d.id === (trip?.driverId ?? 'D1'))!;
  const safety = safetyScore(driver);
  if (!trip) return (
    <div className="demo-grid">
      <Panel title="My trip" className="span-2"><div className="empty-inline"><LuTruck aria-hidden="true" /><p>No active trip. In the Dispatcher view, optimise the route and dispatch a trip.</p></div></Panel>
      <SafetyPanel driver={driver} safety={safety} />
    </div>
  );
  const stops = trip.stopIds.map((id) => s.orders.find((o) => o.id === id)!);
  const next = stops[trip.progress];
  const drive = () => { setMoving(true); setTimeout(() => { setMoving(false); setArrived(true); }, 900); };
  const deliver = (e: React.FormEvent) => {
    e.preventDefault();
    if (recipient.trim().length < 3) { notify('error', 'Recipient name required', 'Proof of delivery needs the name of the person who received the goods.'); return; }
    update((st) => ({
      ...st,
      orders: st.orders.map((o) => (o.id === next.id ? { ...o, status: 'Delivered', deliveredTo: recipient.trim() } : o)),
      trips: st.trips.map((t) => (t.id === trip.id ? { ...t, progress: t.progress + 1 } : t)),
      drivers: st.drivers.map((d) => (d.id === driver.id ? { ...d, hoursToday: +(d.hoursToday + 0.4).toFixed(1), hoursSinceBreak: +(d.hoursSinceBreak + 0.4).toFixed(1) } : d)),
    }), { actor: driver.name, action: `Delivered ${next.tracking} to ${next.name}, received by ${recipient.trim()}` });
    notify('success', 'Delivery recorded', trip.progress + 1 === stops.length ? 'Trip complete. Return to depot.' : 'ETAs updated for the remaining stops.');
    setRecipient(''); setArrived(false);
  };
  const logFuel = (e: React.FormEvent) => {
    e.preventDefault();
    const l = Number(litres);
    if (!(l > 0 && l <= 300)) { notify('error', 'Enter litres between 1 and 300'); return; }
    update((st) => ({ ...st, fuel: [...st.fuel, { at: new Date().toISOString(), litres: l, driverId: driver.id }] }), { actor: driver.name, action: `Logged ${l} L fuel` });
    notify('success', 'Fuel logged'); setLitres('');
  };
  const takeBreak = () => {
    update((st) => ({ ...st, drivers: st.drivers.map((d) => (d.id === driver.id ? { ...d, hoursSinceBreak: 0 } : d)) }), { actor: driver.name, action: 'Took a 30-minute rest break' });
    notify('success', 'Break recorded', 'Safety score updated.');
  };
  return (
    <div className="demo-grid">
      <Panel title={`Stops · trip ${trip.id}`} actions={<AiBadge kind="trained" />}>
        <ol className="stop-list">{stops.map((o, i) => {
          const done = i < trip.progress;
          const dist = !done ? stops.slice(trip.progress, i + 1).reduce((t, p, k, arr) => t + km(k === 0 ? (trip.progress === 0 ? DEPOT : stops[trip.progress - 1]) : arr[k - 1], p), 0) : 0;
          const eta = !done ? predictEta(dist, i - trip.progress, new Date().getHours() >= 16 && new Date().getHours() <= 19, false, s.vehicles.find((v) => v.id === trip.vehicleId)!.heavy) : null;
          return (
            <li key={o.id} className={done ? 'is-done' : i === trip.progress ? 'is-next' : undefined}>
              <span className="stop-list__n">{done ? <LuCheck aria-hidden="true" /> : i + 1}</span>
              <div><strong>{o.name}</strong><span className="muted small">{o.tracking} · {done ? `received by ${o.deliveredTo}` : `${dist.toFixed(1)} km · ETA ${clock(eta!.minutes)}`}</span></div>
            </li>
          );
        })}</ol>
      </Panel>
      <Panel title={next ? `Next: ${next.name}` : 'Trip complete'}>
        {moving && <div className="driving"><span className="spinner" aria-hidden="true" /> Driving to {next.name}…</div>}
        {!moving && !arrived && next && <button className="btn btn--primary" onClick={drive}><LuPlay aria-hidden="true" /> Drive to next stop</button>}
        {arrived && next && (
          <form className="form-stack" onSubmit={deliver}>
            <p className="muted">Arrived at {next.name}. Record proof of delivery.</p>
            <label className="field"><span>Received by</span><input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Name of the person receiving" /></label>
            <button className="btn btn--primary" type="submit"><LuCheck aria-hidden="true" /> Confirm delivery</button>
          </form>
        )}
        <form className="form-row" style={{ marginTop: 16 }} onSubmit={logFuel}>
          <label className="field"><span><LuFuel aria-hidden="true" /> Fuel bought (L)</span><input inputMode="decimal" value={litres} onChange={(e) => setLitres(e.target.value)} /></label>
          <button className="btn btn--ghost" type="submit">Log fuel</button>
        </form>
      </Panel>
      <SafetyPanel driver={driver} safety={safety} onBreak={takeBreak} />
    </div>
  );
};

const SafetyPanel = ({ driver, safety, onBreak }: { driver: { name: string }; safety: ReturnType<typeof safetyScore>; onBreak?: () => void }) => (
  <Panel title={`Safety · ${driver.name}`} actions={<AiBadge kind="rules" />}>
    <div className="risk__row"><span>Safety score</span><strong>{safety.score} / 100</strong></div>
    <Meter value={safety.score / 100} label="Safety score" tone={safety.score < 60 ? '#ef4f6b' : safety.score < 80 ? '#f2a03d' : '#3fbf7f'} />
    {safety.rest && <p className="alert alert--warn" style={{ marginTop: 10 }}><LuTriangleAlert aria-hidden="true" /> Take a 30-minute break before continuing.</p>}
    <ul className="contrib">{safety.rules.map((r) => <li key={r}>{r}</li>)}</ul>
    {onBreak && safety.rest && <button className="btn btn--ghost btn--sm" onClick={onBreak}>Record a break</button>}
  </Panel>
);

// ------------------------------------------------------------------ Customer
const CustomerView = ({ s, notify }: Ctx) => {
  const [code, setCode] = useState('');
  const [found, setFound] = useState<Order | null>(null);
  const [rain, setRain] = useState(false);
  const lookup = (e: React.FormEvent) => {
    e.preventDefault();
    const o = s.orders.find((x) => x.tracking.toLowerCase() === code.trim().toLowerCase());
    if (!o) { setFound(null); notify('error', 'Tracking number not found', 'Check the number on your receipt, e.g. KT-1042.'); return; }
    setFound(o);
  };
  const order = found ? s.orders.find((o) => o.id === found.id)! : null;
  const trip = order?.tripId ? s.trips.find((t) => t.id === order.tripId) : undefined;
  let eta: { minutes: number; parts: { feature: string; value: number; effect: number }[] } | null = null, before = 0, dist = 0;
  if (order && trip && order.status === 'Out for delivery') {
    const stops = trip.stopIds.map((id) => s.orders.find((o) => o.id === id)!);
    const idx = stops.findIndex((p) => p.id === order.id);
    before = idx - trip.progress;
    const path = [trip.progress === 0 ? DEPOT : stops[trip.progress - 1], ...stops.slice(trip.progress, idx + 1)];
    dist = path.slice(1).reduce((t, p, i) => t + km(path[i], p), 0);
    const h = new Date().getHours();
    eta = predictEta(dist, before, h >= 16 && h <= 19, rain, s.vehicles.find((v) => v.id === trip.vehicleId)!.heavy);
  }
  return (
    <div className="demo-grid">
      <Panel title="Track a delivery">
        <form className="chat__form" onSubmit={lookup}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Tracking number, e.g. KT-1042" aria-label="Tracking number" />
          <button className="btn btn--primary btn--sm" type="submit">Track</button>
        </form>
        <div className="chip-row" style={{ marginTop: 8 }}>{s.orders.slice(0, 4).map((o) => <button key={o.id} className="chip" onClick={() => { setCode(o.tracking); setFound(o); }}>{o.tracking}</button>)}</div>
        {order && (
          <div className="result">
            <div className="result__head" style={{ ['--tone' as string]: order.status === 'Delivered' ? '#3fbf7f' : '#4d8df7' }}>
              <span>{order.customer}</span><strong style={{ fontSize: '1.2rem' }}>{order.status === 'Out for delivery' && eta ? `${clock(eta.minutes - 7)} – ${clock(eta.minutes + 8)}` : order.status}</strong>
              <span>{order.status === 'Out for delivery' ? `${before} stop${before === 1 ? '' : 's'} before yours · ${dist.toFixed(1)} km away` : order.status === 'Delivered' ? `Received by ${order.deliveredTo}` : 'Not yet dispatched'}</span>
            </div>
            {eta && (
              <>
                <label className="check"><input type="checkbox" checked={rain} onChange={(e) => setRain(e.target.checked)} /> It is raining (updates the prediction)</label>
                <ul className="contrib">{eta.parts.slice(0, 3).map((c) => <li key={c.feature}>{humanise(c.feature)} = {Number(c.value.toFixed(1))} adds {c.effect.toFixed(0)} min</li>)}</ul>
                <p className="model-card">{modelCard(ETA_MODEL)}</p>
              </>
            )}
          </div>
        )}
      </Panel>
      <Panel title="How the arrival window is calculated" actions={<AiBadge kind="trained" />}>
        <p className="muted">The trained ETA model predicts minutes to arrival from distance still to drive, stops before yours, rush hour, rain and vehicle type. The window is the prediction ±7–8 minutes and updates each time the driver records a delivery.</p>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Fleet manager
const FleetView = ({ s, update, notify }: Ctx) => {
  const fleet = s.vehicles.map((v) => v.telemetry);
  const risks = useMemo(() => s.vehicles.map((v) => ({ v, r: maintenanceRisk(v.telemetry, fleet) })), [s.vehicles]); // eslint-disable-line react-hooks/exhaustive-deps
  const [dates, setDates] = useState<Record<string, string>>({});
  const savedKm = s.trips.reduce((t, x) => t + (x.enteredKm - x.plannedKm), 0);
  const delivered = s.orders.filter((o) => o.status === 'Delivered').length;
  const book = (id: string) => {
    const d = dates[id];
    if (!d || new Date(d) < new Date(new Date().toDateString())) { notify('error', 'Choose a service date from today onwards'); return; }
    const v = s.vehicles.find((x) => x.id === id)!;
    update((st) => ({ ...st, vehicles: st.vehicles.map((x) => (x.id === id ? { ...x, serviceBooked: d } : x)) }), { actor: 'Fleet Manager Ama', action: `Scheduled ${v.plate} for service on ${d}` });
    notify('success', 'Service scheduled', `${v.plate} on ${new Date(d).toLocaleDateString()}.`);
  };
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 4000); return () => clearInterval(t); }, []);
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Kilometres saved" value={`${savedKm.toFixed(1)} km`} note="optimised vs entered order" tone="#3fbf7f" />
        <Kpi label="Deliveries completed" value={`${delivered} / ${s.orders.length}`} />
        <Kpi label="Vehicles at high risk" value={risks.filter((x) => x.r.band === 'High').length} tone="#ef4f6b" note="maintenance engine" />
        <Kpi label="Drivers due a break" value={s.drivers.filter((d) => safetyScore(d).rest).length} tone="#f2a03d" note={`live · updated ${tick % 2 ? 'just now' : 'now'}`} />
      </div>
      <VehicleRegister s={s} update={update} notify={notify} />
      <Panel title="Maintenance risk by vehicle" className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Vehicle</th><th>Engine °C</th><th>Brake wear</th><th>Km since service</th><th>Risk</th><th>Findings</th><th aria-label="Action" /></tr></thead>
          <tbody>{risks.map(({ v, r }) => (
            <tr key={v.id}>
              <td><strong>{v.plate}</strong><br /><small className="muted">{v.model}</small></td>
              <td>{v.telemetry.engineTemp}</td><td>{v.telemetry.brakeWear}%</td><td>{v.telemetry.kmSinceService.toLocaleString()}</td>
              <td><span className="status-tag" style={{ ['--tone' as string]: tone(r.band) }}>{r.band} {Math.round(r.risk * 100)}%</span></td>
              <td className="small">{r.findings.length ? r.findings.map((f) => `${f.component}: ${f.reason}`).join('; ') : 'Within normal range'}</td>
              <td>{v.serviceBooked ? <span className="status-tag" style={{ ['--tone' as string]: '#4d8df7' }}>Service {new Date(v.serviceBooked).toLocaleDateString()}</span> : r.findings.length > 0 && (
                <div className="btn-row"><input type="date" aria-label={`Service date for ${v.plate}`} value={dates[v.id] ?? ''} onChange={(e) => setDates({ ...dates, [v.id]: e.target.value })} /><button className="btn btn--sm btn--primary" onClick={() => book(v.id)}><LuWrench aria-hidden="true" /> Schedule</button></div>
              )}</td>
            </tr>
          ))}</tbody>
        </table></div>
        <HumanReview>The engine flags risk; the fleet manager decides whether a vehicle stays on the road.</HumanReview>
      </Panel>
      <Panel title="Risk score by vehicle"><BarChart label="Maintenance risk %" data={risks.map(({ v, r }) => ({ label: v.plate.slice(0, 7), value: Math.round(r.risk * 100), color: tone(r.band) }))} /></Panel>
      <Panel title="Driver safety" actions={<AiBadge kind="rules" />}>
        <ul className="list-rows">{s.drivers.map((d) => { const sc = safetyScore(d); return (
          <li key={d.id} className="list-rows__block"><strong>{d.name} · {sc.score}/100 {sc.rest && <span className="status-tag" style={{ ['--tone' as string]: '#f2a03d' }}>rest due</span>}</strong><span className="small">{sc.rules.join(' · ')}</span></li>
        ); })}</ul>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Vehicle management (fleet manager)
const VehicleRegister = ({ s, update, notify }: Ctx) => {
  const blank = { plate: '', model: 'Toyota Hiace van', capacityKg: '1200', km: '0' };
  const [f, setF] = useState(blank);
  const busy = new Set(s.trips.filter((t) => t.progress < t.stopIds.length).map((t) => t.vehicleId));
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const plate = f.plate.trim().toUpperCase().replace(/\s+/g, '-');
    // Ghanaian plates: region letters, number, year, e.g. GT-4821-24
    if (!/^[A-Z]{1,3}-\d{1,4}-\d{2}$/.test(plate)) { notify('error', 'Check the number plate', 'Use the format GT-4821-24.'); return; }
    if (s.vehicles.some((v) => v.plate === plate)) { notify('error', 'Already in the fleet', plate); return; }
    const cap = Number(f.capacityKg), km = Number(f.km);
    if (!(cap >= 300 && cap <= 20000) || !(km >= 0 && km <= 50000)) { notify('error', 'Check the numbers', 'Capacity 300–20,000 kg; kilometres since service 0–50,000.'); return; }
    const id = `V${s.vehicles.length + 1}`;
    update((x) => ({ ...x, vehicles: [...x.vehicles, { id, plate, model: f.model, capacityKg: cap, heavy: cap >= 3500, telemetry: { engineTemp: 90, brakeWear: 10, coolantKpa: 110, kmSinceService: km } }] }),
      { actor: 'Fleet Manager Ama', action: `Added ${plate} (${f.model}, ${cap.toLocaleString()} kg) to the fleet` });
    notify('success', 'Vehicle added', `${plate} can now be assigned to trips.`);
    setF(blank);
  };
  const retire = (id: string) => {
    const v = s.vehicles.find((x) => x.id === id)!;
    if (busy.has(id)) { notify('error', 'Vehicle is on a trip', 'Finish or reassign the trip first.'); return; }
    update((x) => ({ ...x, vehicles: x.vehicles.filter((y) => y.id !== id) }), { actor: 'Fleet Manager Ama', action: `Retired ${v.plate} from the fleet` });
    notify('info', 'Vehicle retired', v.plate);
  };
  return (
    <Panel title={`Vehicles (${s.vehicles.length})`} className="span-2">
      <form className="form-grid" onSubmit={add} data-add-vehicle>
        <label className="field"><span>Number plate</span><input value={f.plate} onChange={(e) => setF({ ...f, plate: e.target.value })} placeholder="GT-4821-24" /></label>
        <label className="field"><span>Model</span><select value={f.model} onChange={(e) => { const m = e.target.value; setF({ ...f, model: m, capacityKg: m.includes('4-tonne') ? '4000' : m.includes('K2700') ? '1800' : '1200' }); }}><option>Toyota Hiace van</option><option>Kia K2700</option><option>Isuzu NPR 4-tonne</option></select></label>
        <label className="field"><span>Capacity (kg)</span><input inputMode="numeric" value={f.capacityKg} onChange={(e) => setF({ ...f, capacityKg: e.target.value })} /></label>
        <label className="field"><span>Km since last service</span><input inputMode="numeric" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} /></label>
        <button className="btn btn--primary" type="submit">Add vehicle</button>
      </form>
      <ul className="list-rows" style={{ marginTop: 10 }}>{s.vehicles.map((v) => (
        <li key={v.id}><span><strong>{v.plate}</strong> · {v.model}<br /><small className="muted">{v.capacityKg.toLocaleString()} kg · {v.telemetry.kmSinceService.toLocaleString()} km since service{v.serviceBooked ? ` · service ${v.serviceBooked}` : ''}{busy.has(v.id) ? ' · on a trip' : ''}</small></span>
          <button className="btn btn--sm btn--ghost" onClick={() => retire(v.id)} aria-label={`Retire ${v.plate}`}>Retire</button></li>))}</ul>
    </Panel>
  );
};
