// Unit tests: definition consistency and AI module behaviour. Run: npm run test:unit
import { hospital } from '../src/systems/s01-hospital/definition';
import { validateSystem } from '../src/systems/validate';
import { triage, noShow, forecastDemand, explainLabs, NOSHOW_MODEL } from '../src/systems/s01-hospital/ai';
import { seedHospital } from '../src/systems/s01-hospital/seed';
import { SYSTEMS, ALL_SYSTEMS, MARKETPLACE, findSystem, systemLabel } from '../src/data/systems';
import { marketplace } from '../src/systems/s00-marketplace/definition';
import * as A00 from '../src/systems/s00-marketplace/ai';
import { seedMarket, ME as ME00 } from '../src/systems/s00-marketplace/seed';
import { agriculture } from '../src/systems/s02-agriculture/definition';
import { logistics } from '../src/systems/s03-logistics/definition';
import { elearning } from '../src/systems/s04-elearning/definition';
import { microfinance } from '../src/systems/s05-microfinance/definition';
import * as A2 from '../src/systems/s02-agriculture/ai';
import * as A3 from '../src/systems/s03-logistics/ai';
import * as A4 from '../src/systems/s04-elearning/ai';
import * as A5 from '../src/systems/s05-microfinance/ai';
import { seedLogistics } from '../src/systems/s03-logistics/seed';
import { seedEdu } from '../src/systems/s04-elearning/seed';
import { seedMf } from '../src/systems/s05-microfinance/seed';

import { restaurant } from '../src/systems/s06-restaurant/definition';
import { recruitment } from '../src/systems/s07-recruitment/definition';
import { realEstate } from '../src/systems/s08-real-estate/definition';
import { manufacturing } from '../src/systems/s09-manufacturing/definition';
import { hotel } from '../src/systems/s10-hotel/definition';
import * as A6 from '../src/systems/s06-restaurant/ai';
import * as A7 from '../src/systems/s07-recruitment/ai';
import * as A8 from '../src/systems/s08-real-estate/ai';
import * as A9 from '../src/systems/s09-manufacturing/ai';
import * as A10 from '../src/systems/s10-hotel/ai';
import { MENU, makeHistory } from '../src/systems/s06-restaurant/seed';
import { SAMPLE_CV, seedHr } from '../src/systems/s07-recruitment/seed';
import { seedRe } from '../src/systems/s08-real-estate/seed';
import { seedMfg } from '../src/systems/s09-manufacturing/seed';
import { seedHotel } from '../src/systems/s10-hotel/seed';

import { energy } from '../src/systems/s11-energy/definition';
import { legal } from '../src/systems/s12-legal/definition';
import { waste } from '../src/systems/s13-waste/definition';
import { insurance } from '../src/systems/s14-insurance/definition';
import { events } from '../src/systems/s15-events/definition';
import * as A11 from '../src/systems/s11-energy/ai';
import * as A12 from '../src/systems/s12-legal/ai';
import * as A13 from '../src/systems/s13-waste/ai';
import * as A14 from '../src/systems/s14-insurance/ai';
import * as A15 from '../src/systems/s15-events/ai';
import { seedEnergy } from '../src/systems/s11-energy/seed';
import { SAMPLE_CONTRACT, LIBRARY } from '../src/systems/s12-legal/seed';
import { seedWaste } from '../src/systems/s13-waste/seed';
import { seedIns } from '../src/systems/s14-insurance/seed';
import { seedEvents } from '../src/systems/s15-events/seed';

import { pharmacy } from '../src/systems/s16-pharmacy/definition';
import { fitness } from '../src/systems/s17-fitness/definition';
import { construction } from '../src/systems/s18-construction/definition';
import { salon } from '../src/systems/s19-salon/definition';
import { agribusiness } from '../src/systems/s20-agribusiness/definition';
import * as A16 from '../src/systems/s16-pharmacy/ai';
import * as A17 from '../src/systems/s17-fitness/ai';
import * as A18 from '../src/systems/s18-construction/ai';
import * as A19 from '../src/systems/s19-salon/ai';
import * as A20 from '../src/systems/s20-agribusiness/ai';
import { seedPharm } from '../src/systems/s16-pharmacy/seed';
import { seedGym } from '../src/systems/s17-fitness/seed';
import { seedCon } from '../src/systems/s18-construction/seed';
import { seedSalon } from '../src/systems/s19-salon/seed';
import { seedAgri } from '../src/systems/s20-agribusiness/seed';

import { onlineLearning } from '../src/systems/s21-online-learning/definition';
import * as A21 from '../src/systems/s21-online-learning/ai';
import { seedLms, SAMPLE_SYLLABUS } from '../src/systems/s21-online-learning/seed';
import * as A4x from '../src/systems/s04-elearning/ai';

import { loadAll, ddlFor } from '../scripts/gen-schema';
import { DEMO_TOURS } from '../src/data/demoTours';
import { SCREENSHOTS, PHOTOS } from '../src/data/images';
import { SCENE_ALT, hasScene } from '../src/components/SystemScene';
import { encodeQr } from '../src/core/qr';
import { assessFitness } from '../src/systems/s17-fitness/ai';
import { existsSync as fileExists } from 'node:fs';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const t = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); };

// Registry
t('21 systems with unique numbers and names', SYSTEMS.length === 21 && new Set(SYSTEMS.map((s) => s.num)).size === 21 && new Set(SYSTEMS.map((s) => s.name)).size === 21);
t('21 unique taglines (no duplicated descriptions)', new Set(SYSTEMS.map((s) => s.tagline)).size === 21);
t('System 04 and 21 AI modules do not overlap', SYSTEMS[3].ai.every((a) => !SYSTEMS[20].ai.includes(a)));

// Definition
const issues = validateSystem(hospital);
t('System 01 definition is consistent (DFD balance, ERD keys, notes)', issues.length === 0, issues.join('; '));
const broken = JSON.parse(JSON.stringify(hospital));
broken.dfd1.flows = broken.dfd1.flows.filter((f: { label: string }) => f.label !== 'reminder message');
broken.erd.relations = broken.erd.relations.slice(1);
const bi = validateSystem(broken);
t('Validator catches an unbalanced DFD and a missing ERD relationship', bi.some((x) => x.includes('unbalanced')) && bi.some((x) => x.includes('no relationship')), `${bi.length} issues`);
t('System 01 has 10 ERD entities and 12 relationships', hospital.erd.entities.length === 10 && hospital.erd.relations.length === 12);

// Triage (rules)
const r1 = triage({ symptoms: ['headache'], redFlags: ['chest'], days: 1, ageGroup: 'adult' });
t('Red flag → Emergency / Emergency Unit', r1.urgency === 'Emergency' && r1.clinic === 'Emergency Unit');
const r2 = triage({ symptoms: ['fever', 'diarrhoea', 'vomit'], redFlags: [], days: 2, ageGroup: 'child', temperature: 38.4 });
t('Child with fever + D&V → Urgent / Paediatrics', r2.urgency === 'Urgent' && r2.clinic === 'Paediatrics', `${r2.urgency} ${r2.clinic} score ${r2.score}`);
const r3 = triage({ symptoms: ['cough', 'sorethroat'], redFlags: [], days: 3, ageGroup: 'adult' });
t('Adult cough + sore throat → Routine / General OPD', r3.urgency === 'Routine' && r3.clinic === 'General OPD');
const r4 = triage({ symptoms: ['pregnant'], redFlags: ['pregbleed'], days: 0, ageGroup: 'adult' });
t('Pregnancy bleeding → Emergency / Maternity', r4.urgency === 'Emergency' && r4.clinic === 'Maternity');
t('Every triage result explains itself', [r1, r2, r3, r4].every((r) => r.rules.length > 0));

// No-show (trained model)
const base = { lead_days: 2, prior_no_shows: 0, distance_km: 5, sms_opt_in: 1, specialist_clinic: 0, rain_forecast: 0 };
const low = noShow(base).p, high = noShow({ ...base, lead_days: 21, prior_no_shows: 3, distance_km: 30, sms_opt_in: 0, rain_forecast: 1 }).p;
t('No-show risk rises with lead time, history, distance and no SMS', high > low && high > 0.5 && low < 0.2, `${low.toFixed(2)} → ${high.toFixed(2)}`);
t('No-show model ships honest test metrics', NOSHOW_MODEL.metrics.auc > 0.6 && NOSHOW_MODEL.metrics.auc < 0.95 && NOSHOW_MODEL.training.rows > 1000);

// Forecast (fitted Holt-Winters)
const seed = seedHospital();
const fc = seed.drugs.map((d) => ({ name: d.name, f: forecastDemand(d.history) }));
t('Forecasts are positive with low ≤ next ≤ high', fc.every(({ f }) => f.next > 0 && f.low <= f.next && f.next <= f.high));
t('Hold-out error (MAPE) under 25% for all drugs', fc.every(({ f }) => f.mape < 0.25), fc.map(({ name, f }) => `${name.split(' ')[0]} ${(f.mape * 100).toFixed(1)}%`).join(', '));
const art = fc[0].f;
const peakMonthFc = forecastDemand(seed.drugs[0].history);
t('Antimalarial forecast captures seasonality (fitted series varies > 25%)', Math.max(...peakMonthFc.fitted.slice(12)) / Math.min(...peakMonthFc.fitted.slice(12)) > 1.25, `next ${art.next}`);

// Lab explainer
const ex = explainLabs('Full blood count', { hb: 10.4, wbc: 6.2, plt: 112 }, 'F');
t('Lab explainer flags low Hb and low platelets, normal WBC', ex.abnormal === 2 && ex.lines[0].status === 'low' && ex.lines[1].status === 'normal' && ex.lines[2].status === 'low');
t('Lab summary is plain language and defers to the doctor', /Your doctor will explain/.test(ex.summary) && !/diagnos/i.test(ex.summary));

// ---------------- Systems 02–05: definitions
const defs = [hospital, agriculture, logistics, elearning, microfinance];
defs.forEach((d) => { const iss = validateSystem(d); t(`System ${d.num} definition is consistent`, iss.length === 0, iss.join('; ')); });
const allNotes = defs.flatMap((d) => d.speakerNotes);
t('No speaker note is reused across systems', new Set(allNotes).size === allNotes.length);
const allProblems = defs.flatMap((d) => d.problems);
t('No problem statement is reused across systems', new Set(allProblems).size === allProblems.length);
t('Every AI module has an honest implementation label and note', defs.every((d) => d.aiModules.every((m) => m.implementation && m.implementationNote.length > 30)));
t('Systems 04 and 21 scopes are distinct (04 excludes full LMS)', elearning.scope.outOfScope.some((x) => /System 21/.test(x)));

// ---------------- System 02
const plan = A2.irrigationPlan(2, 'mid', [0, 14, 2, 0, 0, 22, 5], 'loam');
t('02 irrigation skips days where rain covers demand', plan.days[1].decision === 'Skip' && plan.days[5].decision === 'Skip' && plan.days[0].decision === 'Water', plan.days.map((d) => d.decision[0]).join(''));
t('02 irrigation litres = deficit × area (1 mm/m² = 1 L)', Math.abs(plan.days[0].litres - Math.round(plan.etc * 2 * 4047)) <= 1 && plan.saved > 0.2, `${plan.days[0].litres} L, saved ${(plan.saved * 100).toFixed(0)}%`);
const yLow = A2.forecastYield({ season_rain_mm: 600, fertiliser_kg_acre: 0, crop_health: 0.5, improved_seed: 0, weedings: 1 }, 1).perAcre;
const yHigh = A2.forecastYield({ season_rain_mm: 850, fertiliser_kg_acre: 100, crop_health: 0.95, improved_seed: 1, weedings: 3 }, 1).perAcre;
t('02 yield model rises with inputs and is plausible (0.3–3.5 t/acre)', yHigh > yLow && yLow > 0.3 && yHigh < 3.5, `${yLow.toFixed(2)} → ${yHigh.toFixed(2)} t/acre; R² ${A2.YIELD_MODEL.metrics.r2}`);
t('02 assistant matches approved answers and declines unknown questions', !!A2.answerQuestion('how to treat armyworm', 'en') && A2.answerQuestion('price of gold', 'en') === null && /aburo/i.test(A2.answerQuestion('armyworm', 'tw') ?? ''));
t('02 four sample leaves with labels; one below the 85% review threshold', A2.LEAF_SAMPLES.length === 4 && A2.LEAF_SAMPLES.some((l) => l.confidence < 0.85));

// ---------------- System 03
const L = seedLogistics();
const entered = A3.routeKm(L.orders);
const opt = A3.optimiseRoute(L.orders);
t('03 optimiser visits every stop exactly once', opt.route.length === L.orders.length && new Set(opt.route.map((p) => p.id)).size === L.orders.length);
t('03 optimised route is shorter than entered order and no worse than nearest-neighbour', opt.km < entered && opt.km <= opt.nnKm + 1e-9, `${entered.toFixed(1)} → ${opt.km.toFixed(1)} km`);
const fleet = L.vehicles.map((v) => v.telemetry);
const mr = L.vehicles.map((v) => A3.maintenanceRisk(v.telemetry, fleet));
t('03 maintenance flags the worn, hot truck as High and a healthy one as Low', mr[0].band === 'High' && mr[3].band === 'Low', mr.map((m) => m.band).join(','));
const e1 = A3.predictEta(5, 1, false, false, false).minutes, e2 = A3.predictEta(15, 4, true, true, true).minutes;
t('03 ETA grows with distance, stops, peak, rain and truck', e2 > e1 + 30, `${e1.toFixed(0)} → ${e2.toFixed(0)} min; R² ${A3.ETA_MODEL.metrics.r2}`);
t('03 fatigue scorer requires a break after 4 h continuous driving', A3.safetyScore(L.drivers[1]).rest && !A3.safetyScore(L.drivers[0]).rest);

// ---------------- System 04
const strong = A4.estimateAbility([{ b: -1, correct: true }, { b: 0, correct: true }, { b: 1, correct: true }]);
const weak = A4.estimateAbility([{ b: -1, correct: false }, { b: 0, correct: false }, { b: -1.5, correct: false }]);
t('04 IRT ability rises with correct answers', strong.theta > 0.5 && weak.theta < -0.5, `${weak.theta.toFixed(2)} / ${strong.theta.toFixed(2)}`);
t('04 next question is the closest in difficulty', A4.nextItem(1.0, [])!.id === 'q8' || Math.abs(A4.nextItem(1.0, [])!.b - 1.0) <= 0.1);
const E = seedEdu();
const search = A4.buildIndex(E.passages);
t('04 tutor retrieves the transitive-dependency slide', search('what is a transitive dependency')[0].p.slide === 14);
t('04 tutor retrieves WHERE vs HAVING slide', search('difference between where and having')[0].p.slide === 21);
const good = A4.markAnswer(E.submissions[0].answer).suggested, poor = A4.markAnswer(E.submissions[1].answer).suggested;
t('04 marking assistant separates a full answer from a weak one', good >= 8 && poor <= 2, `${good} vs ${poor}`);
const rHigh = A4.dropoutRisk({ attendance_rate: 0.5, active_days_30: 3, average_score: 44, score_trend: -9, late_submissions: 4 }).p;
const rLow = A4.dropoutRisk({ attendance_rate: 0.95, active_days_30: 20, average_score: 82, score_trend: 5, late_submissions: 0 }).p;
t('04 dropout model separates disengaged and engaged students', rHigh > 0.6 && rLow < 0.15, `${rLow.toFixed(2)} / ${rHigh.toFixed(2)}`);

// ---------------- System 05
const M = seedMf();
const akua = M.statements[0], kofi = M.statements[1];
const ca = A5.checkStatement(akua, 'Akua Boateng'), ck = A5.checkStatement(kofi, 'Kofi Mensah');
t('05 genuine statement passes all checks', ca.passed, ca.checks.filter((c) => !c.pass).map((c) => c.name).join(','));
t('05 edited statement fails balance continuity and spike checks', !ck.checks[0].pass && !ck.checks[3].pass);
t('05 name mismatch is detected', !A5.checkStatement(akua, 'Kwame Asante').checks[2].pass);
const csv = A5.parseCsv(A5.toCsv(akua), 'Akua Boateng');
t('05 CSV export round-trips through the parser', csv.txns.length === akua.txns.length && A5.checkStatement(csv, 'Akua Boateng').checks[0].pass);
let csvErr = ''; try { A5.parseCsv('foo,bar\n1,2', 'X'); } catch (e) { csvErr = String(e); }
t('05 malformed CSV is rejected with a message', /columns/.test(csvErr));
const fa = A5.features(akua), fe = A5.features(M.statements[2]);
const sa = A5.creditScore(fa), se = A5.creditScore(fe);
t('05 steady 6-month trader scores higher than thin, indebted file', sa.score > se.score && sa.score >= 300 && sa.score <= 850, `${sa.score} vs ${se.score}`);
const lim = A5.safeLimit(fa, 12, 0.3);
const sch = A5.schedule(lim.maxPrincipal, 12, lim.day);
t('05 safe instalment stays within 30% of weekly net inflow', sch.instalment <= lim.maxInstalment + 0.5 && lim.maxPrincipal > 0, `inst ${sch.instalment.toFixed(0)} ≤ ${lim.maxInstalment.toFixed(0)}; day ${lim.day}`);
t('05 repayment day is a market day for a Fri/Sat trader', ['Friday', 'Saturday'].includes(lim.day));
const ear = A5.effectiveAnnualRate(3000, A5.schedule(3000, 12, 'Friday').instalment, 12);
t('05 effective annual rate exceeds the flat headline rate (fee + amortisation)', ear > 0.48 * 1.5 && ear < 3, `${(ear * 100).toFixed(0)}%`);
t('05 advisor answers late-payment question with figures', /GHS/.test(A5.advise('what if I pay late', { principal: 3000, weeks: 12, instalment: 303, total: 3636, day: 'Friday' }) ?? ''));

// ---------- Systems 06–10
for (const d of [restaurant, recruitment, realEstate, manufacturing, hotel]) { const e = validateSystem(d); t(`${d.num} definition valid (DFD balance, ERD keys, 13 notes, 12 weeks)`, e.length === 0, e.join('; ')); }
const H6 = makeHistory();
const now = 0;
const seq6 = A6.sequence([{ id: 'a', table: 'T1', item: 'banku', cook: 25, orderedAt: now, status: 'Queued' }, { id: 'b', table: 'T1', item: 'redred', cook: 10, orderedAt: now, status: 'Queued' }]);
t('06 slowest dish fires first and both finish together', seq6[0].item === 'banku' && seq6[0].fireAt + 25 * 6e4 === seq6[1].fireAt + 10 * 6e4);
const rec6 = A6.recommend(['jollof'], H6, MENU);
t('06 recommendations exclude basket items and have lift', rec6.length > 0 && rec6.every((r) => r.item.id !== 'jollof' && r.lift > 0), rec6.map((r) => `${r.item.id} ${r.lift.toFixed(2)}`).join(', '));
const fc6 = A6.forecastCovers({ same_day_last_week: 120, weekend: 1, payday: 1, public_holiday: 0, rain: 0, promotion: 0 });
const fc6b = A6.forecastCovers({ same_day_last_week: 120, weekend: 0, payday: 0, public_holiday: 0, rain: 0, promotion: 0 });
t('06 weekend + payday forecast exceeds an ordinary weekday', fc6.covers > fc6b.covers, `${fc6.covers} vs ${fc6b.covers}`);
const hr = seedHr();
const job7 = hr.jobs.find((j) => j.id === 'J1')!;
const m7 = A7.matchCv(SAMPLE_CV, job7);
t('07 sample CV matches the data analyst job strongly', m7.score >= 60 && m7.matched.length >= 2, `score ${m7.score}; missing ${m7.missing.join(',')}`);
t('07 anonymiser removes name, email and phone', !/Kwame|@|\b0\d{9}\b/.test(A7.anonymise(SAMPLE_CV)));
const adv = A7.checkAdvert('We want a young, energetic rockstar who is a digital native.');
t('07 biased advert terms flagged and fixed', adv.flags.length >= 3 && A7.checkAdvert(adv.fixed).flags.length === 0, adv.fixed);
const ar = A7.attritionRisk({ tenure_years: 0.8, overtime_hours_month: 40, satisfaction_1_5: 2, months_since_raise: 30, commute_minutes: 90 });
const ar2 = A7.attritionRisk({ tenure_years: 6, overtime_hours_month: 4, satisfaction_1_5: 4.5, months_since_raise: 6, commute_minutes: 20 });
t('07 overworked, underpaid new hire has higher attrition risk', ar.p > ar2.p, `${(ar.p * 100).toFixed(0)}% vs ${(ar2.p * 100).toFixed(0)}%`);
const re8 = seedRe();
const l1 = re8.listings.find((l) => l.id === 'L1')!, l5 = re8.listings.find((l) => l.id === 'L5')!;
t('08 prime 2-bed valued above a 1-bed in Madina', A8.valuate(l1).fair > A8.valuate(l5).fair * 2, `${A8.valuate(l1).fair.toFixed(0)} vs ${A8.valuate(l5).fair.toFixed(0)}`);
const l6 = re8.listings.find((l) => l.id === 'L6')!; const v6 = A8.valuate(l6);
t('08 flagged listing is above market', A8.priceLabel(l6.asking, v6).label === 'Above market');
const q8 = A8.parseQuery('2 bedroom furnished in East Legon under 8k with generator');
t('08 natural-language query parsed', q8.bedrooms === 2 && q8.maxRent === 8000 && q8.area === 'East Legon' && q8.furnished === true && q8.features.includes('generator'));
const af = A8.affordability(10000, 4000, 12);
t('08 affordability: 40% stretched and 12-month advance illegal', af.band === 'Stretched' && af.illegalAdvance && af.upfront === 52000);
t('08 Hamming distance on hashes', A8.hamming('ff00', 'ff01') === 1 && A8.hamming('abcd', 'abcd') === 0);
const mf = seedMfg();
const capper = A9.failureRisk(mf.machines.find((m) => m.id === 'M2')!), filler = A9.failureRisk(mf.machines.find((m) => m.id === 'M1')!);
t('09 capper motor above alert threshold; filler below', capper.p >= A9.FAILURE_MODEL.threshold! && filler.p < 0.1, `${(capper.p * 100).toFixed(0)}% vs ${(filler.p * 100).toFixed(1)}%`);
const fifo9 = A9.simulate(mf.orders), opt9 = A9.simulate(A9.optimiseSchedule(mf.orders));
t('09 optimised schedule: no more late orders and fewer changeovers than FIFO', opt9.late <= fifo9.late && opt9.changeovers < fifo9.changeovers, `late ${opt9.late}/${fifo9.late}, changeovers ${opt9.changeovers}/${fifo9.changeovers}`);
t('09 optimised schedule keeps every order exactly once', A9.optimiseSchedule(mf.orders).map((o) => o.id).sort().join() === mf.orders.map((o) => o.id).sort().join());
t('09 Pearson correlation of a perfect line is 1', Math.abs(A9.pearson([1, 2, 3, 4], [2, 4, 6, 8]) - 1) < 1e-9);
const top9 = (['speed', 'syrupTemp', 'nozzleHours', 'co2', 'humidity'] as const).map((k) => ({ k, r: Math.abs(A9.pearson(mf.batches.map((b) => b[k]), mf.batches.map((b) => b.defectRate))) })).sort((a, b) => b.r - a.r)[0];
t('09 root cause: line speed has the strongest link to defects', top9.k === 'speed', `${top9.k} r=${top9.r.toFixed(2)}`);
const o9 = A9.oee(480, 48, 1300, 1274, 3);
t('09 OEE = availability × performance × quality', Math.abs(o9.oee - o9.availability * o9.performance * o9.quality) < 1e-12 && o9.availability === 0.9);
const h10 = seedHotel();
const ev = h10.days.find((d) => d.event)!, quiet = h10.days[12];
t('10 event day forecast above a quiet weekday', A10.forecastDay(ev).occ > A10.forecastDay(quiet).occ);
t('10 forecast never below rooms already booked', h10.days.every((d) => A10.forecastDay(d).occ >= d.shareBooked));
const dlx = h10.types.find((x) => x.id === 'DLX')!;
t('10 rate bands and ceiling clamp', A10.recommendRate(dlx, 0.9).rate === 1170 && A10.recommendRate(dlx, 0.3).rate === 765 && A10.recommendRate({ ...dlx, ceiling: 1000 }, 0.95).rate === 1000);
const r10 = A10.routeRequest('Water is leaking from the AC');
t('10 leak routed to maintenance as urgent', r10.dept === 'Maintenance' && r10.urgent && r10.targetMin === 15);
t('10 breakfast routed to room service, not urgent', A10.routeRequest('Can I get breakfast in my room?').dept === 'Room service' && !A10.routeRequest('Can I get breakfast in my room?').urgent);
const plan10 = A10.prioritise(h10.rooms, h10.arrivals, h10.attendants);
t('10 room needed by the next arrival is cleaned first', plan10[0].why.includes('Efua Mensah'), plan10[0].why);

// ---------- Systems 11–15
for (const d of [energy, legal, waste, insurance, events]) { const e = validateSystem(d); t(`${d.num} definition valid (DFD balance, ERD keys, 13 notes, 12 weeks)`, e.length === 0, e.join('; ')); }
const en = seedEnergy();
const rk = en.meters.map((m) => ({ no: m.no, p: A11.theftRisk(m).p })).sort((a, b) => b.p - a.p);
t('11 tampered meters ranked above normal ones', ['M-10302', 'M-10305'].every((n) => rk.slice(0, 3).some((x) => x.no === n)), rk.slice(0, 3).map((x) => `${x.no} ${x.p.toFixed(2)}`).join(', '));
t('11 energy balance: T2 loss high, T1 normal', A11.energyBalance(en.supplied.T2, en.meters.filter((m) => m.transformer === 'T2').reduce((a, m) => a + m.monthKwh, 0)).status === 'High' && A11.energyBalance(en.supplied.T1, en.meters.filter((m) => m.transformer === 'T1').reduce((a, m) => a + m.monthKwh, 0)).status === 'Normal');
t('11 tariff bands priced correctly (330 kWh)', Math.abs(A11.priceKwh(330).cost - (30 * 0.8 + 270 * 1.6 + 30 * 2.1 + 10.7)) < 1e-9);
const pb = A11.projectBill(en.daily, 31, 550);
t('11 bill projection over budget with a safe daily usage', pb.over > 0 && pb.safeDaily !== null && A11.priceKwh(pb.soFar + pb.safeDaily! * 11).cost <= 550, `GH₵ ${pb.bill.cost.toFixed(0)}, keep to ${pb.safeDaily?.toFixed(1)} kWh/day`);
const lf = A11.forecastLoad(en.todayLoad, en.tempsTomorrow, false, false, 13);
const pk = lf.reduce((a, b) => (b.mw > a.mw ? b : a));
t('11 load forecast peaks in the evening above 90% of capacity', pk.hour >= 18 && pk.hour <= 22 && pk.util >= 0.9, `${pk.mw.toFixed(1)} MW at ${pk.hour}:00`);
const t3 = en.topo.transformers.find((x) => x.id === 'T3')!.customers;
t('11 outage locator: 5 of 6 on T3 → transformer T3', A11.locateOutage(t3.slice(0, 5), en.topo)?.device === 'T3');
t('11 outage locator: two transformers on F1 → feeder', A11.locateOutage([...t3.slice(0, 4), ...en.topo.transformers[0].customers.slice(0, 4)], en.topo)?.kind === 'Feeder');
t('11 outage locator: single report → service line', A11.locateOutage([t3[0]], en.topo)?.kind === 'Service line');
const cl = A12.splitClauses(SAMPLE_CONTRACT);
const fl = A12.highlightRisks(cl);
t('12 sample contract split into 10 clauses', cl.length === 10);
t('12 risk flags: auto-renewal, penalty interest, one-sided indemnity and termination, foreign law', ['Auto-renewal', 'Penalty interest', 'One-sided indemnity', 'One-sided termination', 'Foreign governing law'].every((x) => fl.some((f) => f.type === x)) && fl.filter((f) => f.level === 'High').length === 4);
t('12 no false indemnity flag when indemnity is mutual', A12.highlightRisks(A12.splitClauses('1. Indemnity. Each party shall indemnify the other against losses from its own breach.')).length === 0);
t('12 indemnity flag depends on which side the client is', A12.highlightRisks(cl, 'Supplier', 'Customer').every((f) => f.type !== 'One-sided indemnity'));
const ob = A12.extractObligations(cl, SAMPLE_CONTRACT);
t('12 non-renewal deadline = term end − 90 days', ob.termEnd === '2027-11-30' && ob.obligations.some((o) => o.due === '2027-09-01'));
t('12 fixed date and quarterly report extracted', ob.obligations.some((o) => o.due === '2027-01-31') && ob.obligations.some((o) => o.recurrence === 'Quarterly'));
t('12 plain-language glossary', A12.plain('Customer shall indemnify and hold harmless the Supplier') === 'Customer must cover all losses of the Supplier');
t('12 clause search finds mutual termination for everyday wording', A12.searchClauses('how do we get out of the contract early', LIBRARY)[0]?.clause.id === 'S6');
const ws = seedWaste();
const need = ws.bins.filter((b) => A13.needsCollection(b, ws.day).need);
t('13 bins ≥ 70% or forecast to overflow are selected', need.length === 7 && need.every((b) => b.fill >= 70 || A13.needsCollection(b, ws.day).tomorrow >= 100));
t('13 market day increases forecast fill', A13.dailyGain(ws.bins[0], { ...ws.day, market: true }).y > A13.dailyGain(ws.bins[0], { ...ws.day, market: false }).y);
const rt = A13.planRoute(need, ws.depot, ws.station);
t('13 optimised route shorter than fixed route and visits each bin once', rt.km < A13.pathLength([ws.depot, ...ws.bins, ws.station]) && new Set(rt.path.map((p) => p.id)).size === need.length + 2, `${rt.km.toFixed(1)} km`);
t('13 2-opt result no longer than nearest-neighbour order', rt.km <= A13.pathLength([ws.depot, ...need, ws.station]) + 1e-9);
const hs = A13.clusterReports([...ws.reports, { id: 'n', x: 6.62, y: 4.92, size: 'Small', nearDrain: true, area: 'Ashaley Botwe drain', status: 'Open', at: '' }]);
t('13 nearby reports clustered; repeat site gets signage action', hs[0].reports.length === 2 && hs[0].repeat === 1 && /signage/.test(hs[0].action));
t('13 recycling guide matches local item names', A13.askGuide('Where do pure water sachets go?')?.item === 'Water sachets' && A13.askGuide('Milo tin')?.item === 'Drink cans' && A13.askGuide('rocket') === null);
const ins = seedIns();
const fr = (n: string) => A14.fraudScore(ins.claims.find((c) => c.no === n)!.facts).p;
t('14 suspicious new-policy night claims score far above routine claims', fr('CL-3021') >= A14.FRAUD_MODEL.threshold! && fr('CL-3022') >= A14.FRAUD_MODEL.threshold! && fr('CL-3015') < 0.05);
t('14 micro-claim: approve small low-risk claim', A14.microDecision({ estimate: 1100, fraud: 0.02, policyDays: 400, injury: false, analysed: true }).approve);
t('14 micro-claim: injury or large estimate goes to a person', !A14.microDecision({ estimate: 1100, fraud: 0.02, policyDays: 400, injury: true, analysed: true }).approve && !A14.microDecision({ estimate: 7300, fraud: 0.02, policyDays: 400, injury: false, analysed: true }).approve);
const q14 = A14.priceQuote({ value: 120000, age: 34, yearsLicensed: 10, claimFree: 3, use: 'Private', region: 'Greater Accra', tracker: true });
t('14 quote = base × factors (GH₵ 3,950)', q14.premium === 3950);
t('14 ride-hailing and young driver cost more', A14.priceQuote({ value: 120000, age: 22, yearsLicensed: 1, claimFree: 0, use: 'Ride-hailing', region: 'Greater Accra', tracker: false }).premium > q14.premium * 2);
const evs = seedEvents();
const f1 = A15.forecastSales(evs.events[0]);
t('15 forecast final sales ≥ sold now and attendance = 92% show-up', f1.final >= f1.share && f1.attendance === Math.round(f1.final * evs.events[0].capacity * 0.92), `${(f1.final * 100).toFixed(0)}%`);
t('15 bot-like session scores high, human session low', A15.botRisk({ seconds_to_checkout: 3, tickets_in_order: 4, accounts_on_device: 5, orders_from_ip_last_hour: 8, pointer_events: 0 }).p > 0.9 && A15.botRisk({ seconds_to_checkout: 90, tickets_in_order: 2, accounts_on_device: 1, orders_from_ip_last_hour: 0, pointer_events: 40 }).p < 0.05);
t('15 recommender ranks interest-matching festival first', A15.recommend(['afrobeats', 'outdoor'], [], evs.events)[0].e.id === 'E1');
t('15 arrival profile sums to 1', Math.abs(A15.ARRIVAL_PROFILE.reduce((a, b) => a + b, 0) - 1) < 1e-9);
const before = Math.max(...evs.gates.map((g) => A15.simulateGate(f1.attendance, g.share, g.stewards).peakWait));
const plan15 = A15.planGates(f1.attendance, evs.gates, 12);
t('15 gate plan uses all stewards and lowers the worst wait', plan15.gates.reduce((a, g) => a + g.stewards, 0) === 12 && Math.max(...plan15.gates.map((g) => g.peakWait)) < before, `${before.toFixed(0)} → ${Math.max(...plan15.gates.map((g) => g.peakWait)).toFixed(0)} min`);

// ---------- Systems 16–20
for (const d of [pharmacy, fitness, construction, salon, agribusiness]) { const e = validateSystem(d); t(`${d.num} definition valid (DFD balance, ERD keys, 13 notes, 12 weeks)`, e.length === 0, e.join('; ')); }
const l1_ = A16.parseLine('Amoxycilin 500mg tds x 5/7');
t('16 misspelt amoxicillin matched; 1 × 3/day × 5 days = 15', l1_.ingredient === 'amoxicillin' && l1_.quantity === 15, `${l1_.score.toFixed(2)}`);
t('16 shorthand decoded: bd, 2/52, 1g = 2 × 500 mg', A16.parseLine('cipro 500 mg bd x 2/52').quantity === 28 && A16.parseLine('PCM 1g tds x 3/7').quantity === 18);
t('16 brand name mapped to ingredient (Coartem 4 tabs bd x 3/7 = 24)', A16.parseLine('Coartem 4 tabs bd x 3/7').ingredient === 'artemether/lumefantrine' && A16.parseLine('Coartem 4 tabs bd x 3/7').quantity === 24);
t('16 unknown drug not matched', A16.parseLine('Xyzzol 10mg od').drug === null);
const al16_ = A16.checkPrescription(['amoxicillin', 'ibuprofen'], ['warfarin'], ['Penicillin']);
t('16 penicillin allergy and warfarin–ibuprofen bleeding risk flagged, allergy first', al16_[0].severity === 'Allergy' && al16_.some((a) => a.key === 'warfarin-ibuprofen' && a.severity === 'Major'));
t('16 no alerts for a clean malaria prescription', A16.checkPrescription(['artemether/lumefantrine', 'paracetamol'], [], []).length === 0);
const ps16_ = seedPharm();
const alt_ = A16.alternatives('AL-B', 24, (id) => ps16_.stock[id].batches.reduce((a, b) => a + b.qty, 0));
t('16 cheapest equivalent generic offered first', alt_[0].drug.id === 'AL-G' && Math.round(alt_[1].cost - alt_[0].cost) === 58);
const pcm_ = A16.expiryRisk(ps16_.stock.PCM.batches, 327);
t('16 FEFO expiry risk on short-dated paracetamol batch', pcm_[0].id === 'MT-2211' && pcm_[0].atRisk > 400 && pcm_[1].atRisk === 0, `${pcm_[0].atRisk}`);
t('16 rainy season raises antimalarial forecast more than other drugs', (() => { const al = A16.FORMULARY.find((f) => f.id === 'AL-G')!, pc = A16.FORMULARY.find((f) => f.id === 'PCM')!; const d = (x: typeof al, r: boolean) => A16.weeklyForecast(100, x, { rainy: r, harmattan: false, monthEnd: false }).y; return d(al, true) - d(al, false) > 3 * (d(pc, true) - d(pc, false)); })());
const pose_ = (shin: number, thigh: number) => 180 - shin - thigh;
t('17 knee angle geometry (good squat reaches below 100°)', pose_(32, 82) < A17.DEPTH_OK && pose_(22, 40) > A17.DEPTH_OK);
const reps_ = A17.segmentReps([...Array(3)].flatMap(() => [{ knee: 175, lean: 10 }, { knee: 120, lean: 30 }, { knee: 70, lean: 60 }, { knee: 120, lean: 30 }, { knee: 175, lean: 10 }]));
t('17 rep segmentation counts 3 reps_ and flags lean', reps_.length === 3 && reps_.every((r) => !r.ok && r.issues.some((i) => i.startsWith('leaning'))));
const g17_ = seedGym();
t('17 progressive overload: +2.5 kg at RPE 7, −5% at RPE 9, −5% for missed reps_', A17.nextLoad(g17_.me.exercises[0], [8, 8, 8], 7).load === 62.5 && A17.nextLoad(g17_.me.exercises[1], [8, 8, 8], 9).load === 47.5 && A17.nextLoad(g17_.me.exercises[2], [10, 10, 8], 8).load === 42.5);
const n17_ = A17.nutrition(g17_.me.profile);
t('17 Mifflin–St Jeor BMR and targets', n17_.bmr === 1778 && n17_.kcal === 2760 && n17_.protein === 144);
t('17 weight-loss target never more than 500 kcal below maintenance', (() => { const x = A17.nutrition({ ...g17_.me.profile, goal: 'lose' }); return x.tdee - x.kcal <= 500 && x.kcal >= x.bmr; })());
const ch_ = g17_.members.map((m) => ({ n: m.name, p: A17.churnRisk(m).p })).sort((a, b) => b.p - a.p);
t('17 disengaged new member has highest churn risk', ch_[0].n === 'Esi Nyarko' && ch_[ch_.length - 1].p < 0.05);
t('17 quiet-time suggestions avoid the evening peak on weekdays', A17.quietTimes(A17.crowdForecast(g17_.history, 2)).every((q) => q.h < 16 || q.h > 20));
const c18_ = seedCon();
const cp_ = A18.cementPlan(c18_.plan, c18_.stock, c18_.leadDays);
t('18 cement plan: concreting days use most cement; urgent order', cp_.use[0] > cp_.use[1] && cp_.use[3] > cp_.use[4] && cp_.urgent && cp_.order > 0, `${cp_.cover.toFixed(1)} days, order ${cp_.order}`);
t('18 rain reduces cement use', A18.cementForDay({ ...c18_.plan[0], rain: true }) < A18.cementForDay(c18_.plan[0]));
t('18 slipping milestone has highest delay risk', A18.delayRisk(c18_.milestones[2]).p > 0.8 && A18.delayRisk(c18_.milestones[1]).p < 0.5);
const cl18_ = A18.clashes(c18_.elements);
t('18 two hard clashes found (duct × beam, tray × column)', cl18_.length === 2 && cl18_.every((c) => c.kind === 'Hard'));
t('18 clearance rule: 50 mm under a beam is a soft clash for a duct', A18.clashes([c18_.elements[2], { ...c18_.elements[3], min: [1, -0.5, 2.55], max: [5, 0.9, 2.95] }])[0]?.kind === 'Soft');
const s19_ = seedSalon();
const st19_ = s19_.stylists[0];
const slots_ = A19.freeSlots(st19_, s19_.bookings[0].day, 240, s19_.bookings);
t('19 free slots_ never overlap existing bookings', slots_.every((t0) => !A19.conflicts({ client: 'x', stylist: 'S1', service: 'braids', day: s19_.bookings[0].day, startMin: t0, endMin: t0 + 240, discount: 0 }, s19_.bookings)) && slots_.length > 0);
t('19 conflict detected for overlapping booking', A19.conflicts({ client: 'x', stylist: 'S1', service: 'cut', day: s19_.bookings[0].day, startMin: 14 * 60, endMin: 14 * 60 + 45, discount: 0 }, s19_.bookings));
const m19_ = A19.matchStylists(s19_.services[1], s19_.stylists, s19_.history, 'Adjoa Mensah', [1, 2, 3].map((i) => new Date(Date.now() + i * 864e5).toISOString().slice(0, 10)), s19_.bookings);
t('19 only skilled stylists matched; returning client’s stylist ranked first', m19_.every((x) => x.s.skills.includes('braids')) && m19_[0].s.name === 'Ama');
t('19 weekday morning gets a discount, Saturday evening none', A19.discountFor(A19.slotDemand(2, 9, false, false)) > 0 && A19.discountFor(A19.slotDemand(6, 18, false, false)) === 0);
const due_ = A19.dueBack(s19_.visits);
t('19 overdue regular client listed first', due_[0].client === 'Kobby Owusu' && due_[0].overdue > 10);
const a20_ = seedAgri();
const pa_ = A20.priceAdvice(a20_.market);
t('20 farm-gate price below wholesale and ordered A > B > C', pa_.farmGate.A < pa_.wholesale && pa_.farmGate.A > pa_.farmGate.B && pa_.farmGate.B > pa_.farmGate.C);
t('20 lean season raises the price forecast', A20.priceAdvice({ ...a20_.market, lean: true }).wholesale > pa_.wholesale);
const gp_ = { A: Math.round(pa_.farmGate.A), B: Math.round(pa_.farmGate.B), C: Math.round(pa_.farmGate.C) };
const mt_ = A20.matchOrders(a20_.lots, a20_.orders, gp_);
t('20 matcher fills orders using the lowest acceptable grade first', mt_.find((x) => x.order === 'OR-31')!.lot === 'LT-12' && mt_.filter((x) => x.order === 'OR-31').reduce((a, b) => a + b.crates, 0) === 60 && mt_.find((x) => x.order === 'OR-32')!.lot === 'LT-13');
const ro_ = A20.routeOptions(60, 900, 0.8);
t('20 refrigeration cuts spoilage risk; recommendation is lowest expected total', ro_.find((r) => r.id === 'cold')!.p < ro_.find((r) => r.id === 'day')!.p && ro_[0].total === Math.min(...ro_.map((r) => r.total)));
t('20 very ripe, high-value load makes refrigeration worthwhile', A20.routeOptions(60, 4000, 0.95)[0].id === 'cold');

// ---------- System 21
{ const e = validateSystem(onlineLearning); t('21 definition valid (DFD balance, ERD keys, 13 notes, 12 weeks)', e.length === 0, e.join('; ')); }
t('21 AI module names do not overlap with System 04', onlineLearning.aiModules.every((m) => !SYSTEMS[3].ai.includes(m.name)));
t('21 System 04 module exports are not reused by System 21', Object.keys(A21).every((k) => !(k in A4x)));
const o21 = A21.parseSyllabus(SAMPLE_SYLLABUS);
t('21 syllabus parsed into 4 modules, 8 lessons, 8 outcomes', o21.modules.length === 4 && o21.modules.reduce((a, m) => a + m.lessons.length, 0) === 8 && o21.modules.reduce((a, m) => a + m.outcomes.length, 0) === 8);
t('21 Bloom levels from verbs', A21.bloomOf('Draw a level-1 data flow diagram').level === 'Apply' && A21.bloomOf('Design an ERD').level === 'Create' && A21.bloomOf('Define cohesion').level === 'Remember' && A21.bloomOf('Justify the choice').level === 'Evaluate');
const s21 = seedLms();
const dq = A21.draftQuestions(s21.lessons.map((l) => ({ title: l.title, body: l.paragraphs.map((p) => p.text).join(' ') })));
t('21 draft questions have 4 distinct options with the key term as answer', dq.length >= 4 && dq.every((q) => new Set(q.options).size === 4 && q.stem.includes('______')));
const tl = A21.tutor('What is a data store?', s21.lessons[2], 'study');
t('21 tutor answers from the right paragraph', tl.kind === 'answer' && 'source' in tl && tl.source === 'Data stores');
t('21 tutor: hint in assignment mode, locked in exam, refuses off-topic', A21.tutor('balanced levels', s21.lessons[2], 'assignment').kind === 'hint' && A21.tutor('anything', s21.lessons[2], 'exam').kind === 'locked' && A21.tutor('how do I cook jollof rice', s21.lessons[2], 'study').kind === 'none');
const ia = A21.itemAnalysis(s21.responses, s21.items);
t('21 item analysis: Q3 too easy, Q6 negative discrimination with C suggested, Q7 unused distractor', ia[2].flags.includes('too easy') && ia[5].d < 0 && ia[5].upperTopWrong === 'C' && ia[6].flags.some((f) => f.includes('option D')));
t('21 good items not flagged', ia[0].flags.length === 0 && ia[3].flags.length === 0);
t('21 marking against the key', A21.markExam([0, 1, 0, 1, 1, 0, 1, 2], s21.items) === 8 && A21.markExam([1, 1, 0, 1, 1, 0, 1, 2], s21.items) === 7);
const sp = A21.similarityPairs(s21.submissions);
t('21 near-identical assignments flagged; different topics not', sp[0].flag && [sp[0].a.who, sp[0].b.who].sort().join() === 'Kwame Asante,Yaw Boateng' && sp.filter((p) => p.flag).length === 1);
const f21 = A21.forecastMark(s21.students[0]);
t('21 grade forecast in range with band', f21.mark > 40 && f21.mark < 70 && f21.low < f21.mark && A21.gradeBand(f21.mark) === 'D');
t('21 exam needed: coursework 64 → 74% for B (70)', Math.ceil(A21.examNeeded(64, 70)) === 74);
t('21 better engagement raises the forecast', A21.forecastMark({ ...s21.students[0], attendance_pct: 98, lessons_completed_pct: 100, late_submissions: 0 }).mark > f21.mark);

// ---------- Database schema stays in step with the ERDs
{
  const all = await loadAll();
  const committed = readFileSync(new URL('../../database/migrations/002_system_schemas.sql', import.meta.url), 'utf8');
  t('database migration matches all 22 ERDs, Option 1 included (run npm run gen:schema after changing an ERD)', all.length === 22 && all.every((l) => committed.includes(ddlFor(l))));
}

// ---------- Option 1: AI-Powered Online Marketplace (the group's original proposal)
{
  t('Option 1 listed first, before the 21 systems', ALL_SYSTEMS.length === 22 && ALL_SYSTEMS[0] === MARKETPLACE && findSystem('00') === MARKETPLACE && findSystem('marketplace') === MARKETPLACE && systemLabel(MARKETPLACE) === 'Option 1');
  const e = validateSystem(marketplace);
  t('Option 1 definition valid (DFD balance, ERD keys, 13 notes, 12 weeks)', e.length === 0, e.join('; '));
  t('Option 1 keeps the proposal’s FR1–FR10, 3 stakeholders and 13 use cases', marketplace.functional.length === 10 && marketplace.stakeholders.length === 3 && marketplace.useCase.cases.length === 13);
  t('Option 1 ERD has the 7 entities of the proposal', ['USER', 'ORDER', 'PAYMENT', 'CATEGORY', 'REVIEW', 'ORDER_ITEM', 'PRODUCT'].every((n) => marketplace.erd.entities.some((x) => x.name === n)) && marketplace.erd.entities.length === 7);
  t('Option 1 timeline matches the proposal (AI integration weeks 7–9, deployment week 12)', marketplace.timeline.some((x) => x.name === 'AI integration' && x.start === 7 && x.end === 9) && marketplace.timeline.some((x) => x.start === 12 && x.end === 12));
  const m = seedMarket();
  const sr = A00.smartSearch('cheap black shoes for school', m.products);
  t('00 smart search: colour and keywords', sr.results[0]?.product.id === 'P01' && sr.parsed.colour === 'black');
  t('00 smart search: typo tolerance (sneakrs → sneakers)', A00.smartSearch('sneakrs', m.products).results[0]?.product.id === 'P01');
  const under = A00.smartSearch('phone accessories under 100', m.products);
  t('00 smart search: price limit parsed and applied', under.parsed.maxPrice === 100 && under.results.length > 0 && under.results.every((r) => r.product.price <= 100));
  t('00 smart search: pending products hidden', !A00.smartSearch('gold pendant', m.products).results.length);
  const model = A00.fitCf(m.history, m.products.map((p) => p.id));
  t('00 CF similarity symmetric and zero on the diagonal', model.sim.every((row, i) => row[i] === 0 && row.every((v, j) => Math.abs(v - model.sim[j][i]) < 1e-12)));
  const owned = m.history.filter((o) => o.customer === ME00).flatMap((o) => o.items);
  const recs = A00.recommend(model, owned, owned, m.products, 4);
  t('00 recommendations exclude owned and out-of-stock items', recs.length === 4 && recs.every((r) => !owned.includes(r.product.id) && r.product.stock > 0));
  t('00 phone buyers are recommended phone accessories', A00.recommend(model, ['P05'], [], m.products, 3).some((r) => ['P06', 'P07', 'P08'].includes(r.product.id)));
  const pos = A00.analyseReview('Excellent phone, very fast. Highly recommend.', 5), neg = A00.analyseReview('Not good. It broke after a week.', 2);
  t('00 sentiment: positive and negative, with negation', pos.label === 'positive' && neg.label === 'negative' && neg.words.some((w) => w.word === 'not good' && w.value < 0));
  t('00 sentiment: abuse, spam and rating contradictions flagged', A00.analyseReview('The seller is a thief', 1).flag === 'Abusive language' && /link or phone/.test(A00.analyseReview('Buy from me on whatsapp 0244000000', 3).flag ?? '') && /contradicts/.test(A00.analyseReview('Terrible, worst purchase', 5).flag ?? ''));
  const f = A00.holt([38, 42, 47, 55, 61, 66]);
  t('00 Holt forecast follows the upward trend with a range', f.value > 66 && f.low <= f.value && f.high >= f.value, `${f.value} (${f.low}–${f.high})`);
  t('00 Holt forecast of a flat series stays flat', Math.abs(A00.holt([20, 20, 20, 20, 20, 20]).value - 20) <= 1);
  t('00 low-stock reorder for Black School Sneakers (4 left)', A00.reorder(m.products[0], f) > 60);
  const orders = m.orders.filter((o) => o.customer === ME00).map((o) => ({ id: o.id, status: o.status, eta: o.eta, items: [] as string[] }));
  t('00 assistant: order #1042 is out for delivery (as in the proposal mockup)', /out for delivery and should arrive today before 5 PM/.test(A00.assistant('Where is my order #1042?', orders, m.products, []).text));
  const gift = A00.assistant('Suggest a gift under GHS 200', orders, m.products, ['Shoes']);
  t('00 assistant: 3 gifts under GHS 200', gift.products?.length === 3 && gift.products.every((p) => p.price <= 200));
  t('00 assistant: unknown question handed to staff, unknown order not invented', !!A00.assistant('Can you fix my laptop?', orders, m.products, []).handover && /can’t find order #9999/.test(A00.assistant('where is order #9999', orders, m.products, []).text));
  t('00 assistant: stock question finds the right product', /Leather School Bag: 12 in stock/.test(A00.assistant('Do you have the leather school bag?', orders, m.products, []).text));
}

// ---------- Requirements audit additions
{
  const slugs = ALL_SYSTEMS.map((x) => x.slug);
  t('Each of the 22 systems has its own demo description (section O)', ALL_SYSTEMS.every((x) => DEMO_TOURS[x.num]?.length > 60) && new Set(Object.values(DEMO_TOURS)).size === 22);
  t('Each system has its own scene illustration with alt text', slugs.every((x) => hasScene(x) && SCENE_ALT[x]?.startsWith('Illustration:')) && new Set(slugs.map((x) => SCENE_ALT[x])).size === 22);
  const shotFiles = Object.values(SCREENSHOTS).flat();
  t('Every system has demo screenshots for each user role, and the files exist', slugs.every((x) => (SCREENSHOTS[x] ?? []).length >= 3) && shotFiles.every((f) => fileExists(new URL(`../public/${f.file}`, import.meta.url)) && fileExists(new URL(`../public/${f.thumb}`, import.meta.url))), `${shotFiles.length} screenshots`);
  t('Registered photos (if any) have credit, source URL, licence and alt text', Object.values(PHOTOS).every((p) => p.credit && p.url.startsWith('https://') && p.licence && p.alt.length >= 15));
  const q1 = encodeQr('HBF-0003-7K2Q'), q2 = encodeQr('Ticket ' + 'x'.repeat(150));
  t('QR encoder: version 1 is 21×21 and version 9 is 53×53 with finder patterns', q1.length === 21 && q2.length === 53 && q1[0].slice(0, 7).every(Boolean) && q1[6].slice(0, 7).every(Boolean) && !q1[1][1]);
  const fit = assessFitness({ sex: 'female', age: 30, heightCm: 165, weightKg: 62, waistCm: 74, restingHr: 58, pushUps: 22, plankSec: 130, sitReachCm: 38, parq: false });
  const weak = assessFitness({ sex: 'male', age: 45, heightCm: 175, weightKg: 98, waistCm: 104, restingHr: 86, pushUps: 4, plankSec: 20, sitReachCm: 8, parq: true });
  t('17 fitness assessment: fit member Advanced, unfit member Beginner with doctor clearance', fit.level === 'Advanced' && fit.bmi === 22.8 && weak.level === 'Beginner' && weak.clearance && weak.lines[1].rating.startsWith('Above 0.5'));
}

console.log(`\n${pass}/${pass + fail} unit checks passed`);
process.exit(fail ? 1 : 0);
