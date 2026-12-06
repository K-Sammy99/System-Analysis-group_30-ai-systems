import { tfidfSimilarity, tokens } from '../text';

// System 12 AI modules (rules, retrieval and extraction; no trained model).

export interface Clause { no: string; title: string; text: string }
export type Level = 'High' | 'Medium' | 'Low';
export interface Flag { id: string; clause: string; type: string; level: Level; why: string; suggest: string; stdHint: string }

// ---------------------------------------------- Clause segmentation
export const splitClauses = (text: string): Clause[] => {
  const lines = text.replace(/\r/g, '').split('\n');
  const out: Clause[] = [];
  let cur: Clause | null = null;
  for (const raw of lines) {
    const line = raw.trim();
    const m = line.match(/^(\d{1,2}(?:\.\d{1,2})?)[.)]?\s+(.*)$/);
    if (m) {
      if (cur) out.push(cur);
      const rest = m[2];
      const head = rest.match(/^([A-Z][A-Za-z &-]{2,40})[.:]\s*(.*)$/);
      cur = { no: m[1], title: head ? head[1] : '', text: head ? head[2] : rest };
    } else if (cur && line) cur.text += (cur.text ? ' ' : '') + line;
  }
  if (cur) out.push(cur);
  if (out.length) return out;
  // no numbering: fall back to paragraphs
  return text.split(/\n\s*\n/).map((p, i) => ({ no: String(i + 1), title: '', text: p.replace(/\s+/g, ' ').trim() })).filter((c) => c.text.length > 20);
};

// ---------------------------------------------- 1. Risk highlighter (Rules)
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const RULES: ((c: Clause, us: string, them: string) => Omit<Flag, 'id' | 'clause'> | null)[] = [
  (c) => (/automatic(ally)?\s+renew|auto-?renew|renew(ed)?\s+automatically/i.test(c.text)
    ? { type: 'Auto-renewal', level: 'High', why: 'The contract renews by itself unless notice is given in time; missing the date locks you in for another term.', suggest: 'Shorten the notice period to 30 days or make renewal require written agreement.', stdHint: 'mutual renewal written agreement notice' } : null),
  (c) => { const m = c.text.match(/interest\s+(?:at|of)\s+(\d+(?:\.\d+)?)\s*%\s*(?:per|a|each)\s*month/i);
    return m && Number(m[1]) >= 2 ? { type: 'Penalty interest', level: 'High', why: `${m[1]}% per month is about ${Math.round(((1 + Number(m[1]) / 100) ** 12 - 1) * 100)}% a year on late payments.`, suggest: 'Limit late-payment interest to the bank policy rate plus 2% a year.', stdHint: 'late payment interest policy rate' } : null; },
  (c, _us, them) => (new RegExp(`${esc(them)}\\s+may\\s+(increase|change|vary|revise)[^.]*prices?[^.]*(at any time|from time to time)`, 'i').test(c.text) || new RegExp(`${esc(them)}\\s+may\\s+(increase|change|vary|revise)[^.]*(at any time|from time to time)`, 'i').test(c.text)
    ? { type: 'Unilateral price change', level: 'Medium', why: `${them} can raise prices whenever it wants with only short notice.`, suggest: 'Allow one increase a year, capped at inflation, with a right to terminate.', stdHint: 'price increase once year inflation cap' } : null),
  (c, us, them) => (new RegExp(`${esc(us)}\\s+shall\\s+indemnify`, 'i').test(c.text) && !new RegExp(`${esc(them)}\\s+shall\\s+indemnify|each party shall indemnify`, 'i').test(c.text)
    ? { type: 'One-sided indemnity', level: 'High', why: `Only you (${us}) promise to cover the other side’s losses, even ones you did not cause.`, suggest: 'Make the indemnity mutual and limited to losses caused by each party’s breach or negligence.', stdHint: 'mutual indemnity each party losses breach negligence' } : null),
  (c) => (/liability[^.]*shall not exceed[^.]*(one \(1\) month|1 month|one month|preceding month)/i.test(c.text)
    ? { type: 'Very low liability cap', level: 'Medium', why: 'If they cause you a loss, you can recover at most one month of fees.', suggest: 'Cap liability at 12 months of fees, with no cap for fraud, data breach or death and injury.', stdHint: 'liability cap twelve months fees exclusions' } : null),
  (c, us, them) => (new RegExp(`${esc(them)}\\s+may\\s+terminate[^.]*convenience`, 'i').test(c.text) && !new RegExp(`(${esc(us)}|either party|each party)\\s+may\\s+terminate[^.]*convenience`, 'i').test(c.text)
    ? { type: 'One-sided termination', level: 'High', why: `${them} can end the contract without reason; you can only end it for serious breach.`, suggest: 'Give both parties the same right to terminate for convenience on 60 days’ notice.', stdHint: 'either party terminate convenience notice' } : null),
  (c) => { const m = c.text.match(/governed by (?:and construed in accordance with )?the laws? of ([A-Z][a-zA-Z ]+?)(?:[,.]| and)/);
    return m && !/ghana/i.test(m[1]) ? { type: 'Foreign governing law', level: 'Medium', why: `Disputes would follow the law of ${m[1].trim()}${/courts? of/i.test(c.text) ? ' in foreign courts' : ''}, which is costly for a Ghanaian business.`, suggest: 'Use Ghanaian law with arbitration in Accra under the Alternative Dispute Resolution Act, 2010 (Act 798).', stdHint: 'governing law ghana arbitration accra' } : null; },
  (c) => (/unlimited liability|liability shall be unlimited/i.test(c.text) ? { type: 'Unlimited liability', level: 'High', why: 'You could be liable for any amount.', suggest: 'Agree a cap linked to contract value.', stdHint: 'liability cap twelve months fees' } : null),
  (c, us) => (new RegExp(`${esc(us)}\\s+(hereby\\s+)?assigns?\\s+(to [^.]*?)?all (intellectual property|rights)`, 'i').test(c.text) ? { type: 'IP assignment', level: 'Medium', why: 'You give away ownership of work or materials.', suggest: 'Grant a licence instead of assigning ownership.', stdHint: 'intellectual property licence ownership' } : null),
  (c) => (/shall not[^.]*(compete|engage in any similar business)/i.test(c.text) ? { type: 'Non-compete', level: 'Medium', why: 'Restricts your future business activities.', suggest: 'Limit to 6 months and the specific services supplied.', stdHint: 'non-solicitation limited period' } : null),
];
export const highlightRisks = (clauses: Clause[], us = 'Customer', them = 'Supplier'): Flag[] =>
  clauses.flatMap((c) => RULES.map((r) => r(c, us, them)).filter(Boolean).map((f, i) => ({ ...(f as Omit<Flag, 'id' | 'clause'>), id: `${c.no}-${i}`, clause: c.no })));

// ---------------------------------------------- 2. Plain-language summariser (Rules; LLM optional on server)
export const GLOSSARY: [RegExp, string][] = [
  [/indemnify and hold harmless/gi, 'cover all losses of'], [/\bindemnify\b/gi, 'cover the losses of'],
  [/\b(It|it|Agreement|payments|this Agreement)\s+shall\b/g, '$1 will'], [/\bshall\b/gi, 'must'], [/in the event that/gi, 'if'],
  [/notwithstanding/gi, 'despite'], [/hereinafter/gi, ''], [/for convenience/gi, 'without giving a reason'], [/material breach/gi, 'serious breach'],
  [/governed by the laws of/gi, 'follows the law of'], [/terminate/gi, 'end'], [/prior written notice/gi, 'written notice in advance'], [/the then-current term/gi, 'the current term'],
  [/pursuant to/gi, 'under'], [/\bsuccessive\b/gi, 'further'], [/\s{2,}/g, ' '],
];
export const plain = (t: string) => GLOSSARY.reduce((s, [re, rep]) => s.replace(re, rep), t).trim();
export const sentences = (text: string) => text.replace(/\n+/g, ' ').split(/(?<=[.;])\s+(?=[A-Z(])/).map((s) => s.trim()).filter((s) => s.length > 25 && s.length < 400);
export const summarise = (clauses: Clause[], k = 5) => {
  const sents = clauses.flatMap((c) => sentences(c.text));
  if (!sents.length) return [];
  const sim = tfidfSimilarity(sents);
  const scored = sents.map((s, i) => {
    let centrality = 0;
    for (let j = 0; j < sents.length; j++) if (j !== i) centrality += sim(i, j);
    const boost = (/(GH₵|GHS|\$|%|\d+\s*(days|months|years|hours))/i.test(s) ? 0.6 : 0) + (/\b(shall|must|may terminate|liable|pay)\b/i.test(s) ? 0.4 : 0);
    return { i, s, score: centrality / Math.max(1, sents.length - 1) + boost * 0.3 };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, k).sort((a, b) => a.i - b.i).map((x) => plain(x.s));
};

// ---------------------------------------------- 3. Clause searcher (TF-IDF retrieval)
export interface StdClause { id: string; title: string; category: string; text: string }
// Small legal synonym list so everyday words reach the formal vocabulary of the library.
export const SYNONYMS: [RegExp, string][] = [
  [/roll(ing|s)?\s*over|rollover|extend(s|ed)? itself/i, 'renew renewal'], [/\b(stop|cancel|exit|get out|walk away)\b/i, 'terminate termination'],
  [/\b(court|dispute|sue|lawsuit|argument)s?\b/i, 'disputes arbitration governing law'], [/\b(cap|maximum|limit)\b/i, 'liability limited cap'],
  [/\b(compensate|cover (our|their) losses|damages)\b/i, 'indemnify indemnity losses'], [/\b(fee|charge|price)s? (go up|rise|increase)/i, 'price increase'],
  [/\b(secret|nda)\b/i, 'confidential confidentiality'], [/\b(late|overdue)\b/i, 'late payment interest'], [/\b(privacy|personal data|hack)\b/i, 'data protection breach'],
];
export const expandQuery = (q: string) => SYNONYMS.reduce((s, [re, add]) => (re.test(q) ? `${s} ${add}` : s), q);
export const searchClauses = (query: string, library: StdClause[], k = 3) => {
  if (!tokens(query).length) return [];
  const sim = tfidfSimilarity([expandQuery(query), ...library.map((c) => `${c.title} ${c.category} ${c.text}`)]);
  return library.map((c, i) => ({ clause: c, score: sim(0, i + 1) })).filter((x) => x.score > 0.02).sort((a, b) => b.score - a.score).slice(0, k);
};

// ---------------------------------------------- 4. Obligation & deadline extractor (Rules)
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DATE_RE = /(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December),?\s+(\d{4})/i;
export const parseDate = (s: string) => { const m = s.match(DATE_RE); return m ? new Date(Date.UTC(+m[3], MONTHS.indexOf(m[2].toLowerCase()), +m[1])) : null; };
const num = (s: string) => { const m = s.match(/\((\d+)\)/) ?? s.match(/\b(\d+)\b/); return m ? Number(m[1]) : NaN; };
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);
const addMonths = (d: Date, n: number) => { const x = new Date(d); x.setUTCMonth(x.getUTCMonth() + n); return x; };
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export interface Obligation { text: string; clause: string; owner: string; due?: string; recurrence?: string; kind: 'Deadline' | 'Recurring' | 'On event' | 'Survives' }
export const extractObligations = (clauses: Clause[], fullText: string, parties: string[] = ['Customer', 'Supplier']) => {
  const effMatch = fullText.match(new RegExp(`(?:effective|commenc\\w+|dated)[^.]{0,40}?${DATE_RE.source}`, 'i'));
  const effective = effMatch ? parseDate(effMatch[0]) : null;
  const termM = fullText.match(/initial (?:term|period) of [a-z-]*\s*\(?(\d+)\)?\s*(months|years)/i);
  const termMonths = termM ? Number(termM[1]) * (/year/i.test(termM[2]) ? 12 : 1) : null;
  const termEnd = effective && termMonths ? addDays(addMonths(effective, termMonths), -1) : null;
  const out: Obligation[] = [];
  const ownerOf = (s: string) => parties.find((p) => new RegExp(`${p}\\s+(shall|must|will)`, 'i').test(s)) ?? (/either party|each party/i.test(s) ? 'Both parties' : parties[0]);
  for (const c of clauses) {
    for (const s of sentences(c.text)) {
      const before = s.match(/(?:not less than|at least)?\s*([a-z-]+\s*\(\d+\)|\d+)\s*days?\s*(?:before|prior to)\s+(?:the\s+)?(?:end|expiry|expiration)/i);
      if (before && termEnd) { out.push({ text: `Last day to give ${/renew/i.test(s) ? 'non-renewal ' : ''}notice (${num(before[1])} days before term ends ${iso(termEnd)})`, clause: c.no, owner: 'Both parties', due: iso(addDays(termEnd, -num(before[1]))), kind: 'Deadline' }); continue; }
      const fixed = s.match(new RegExp(`\\b(?:by|on or before|no later than)\\s+${DATE_RE.source}`, 'i'));
      if (fixed) { out.push({ text: plain(s).replace(/\s*\.$/, ''), clause: c.no, owner: ownerOf(s), due: iso(parseDate(fixed[0])!), kind: 'Deadline' }); continue; }
      const quarterly = s.match(/within\s+([a-z-]+\s*\(\d+\)|\d+)\s*days?\s*(?:of|after)\s+the end of each (quarter|month)/i);
      if (quarterly) {
        const n = num(quarterly[1]); const base = effective ?? new Date();
        const step = quarterly[2].toLowerCase() === 'quarter' ? 3 : 1;
        let end = new Date(Date.UTC(base.getUTCFullYear(), Math.floor(base.getUTCMonth() / step) * step + step, 0));
        const now = new Date(); while (addDays(end, n) < now) end = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + step + 1, 0));
        out.push({ text: plain(s).replace(/\s*\.$/, ''), clause: c.no, owner: ownerOf(s), due: iso(addDays(end, n)), recurrence: step === 3 ? 'Quarterly' : 'Monthly', kind: 'Recurring' }); continue;
      }
      const within = s.match(/within\s+([a-z-]+\s*\(\d+\)|\d+)\s*(days?|hours?)/i);
      if (within && /\bshall\b|\bmust\b/i.test(s)) { out.push({ text: plain(s).replace(/\s*\.$/, ''), clause: c.no, owner: ownerOf(s), recurrence: `${num(within[1])} ${within[2].toLowerCase()} after trigger`, kind: 'On event' }); continue; }
      const survive = s.match(/for a period of\s+([a-z-]+\s*\(\d+\)|\d+)\s*years? (?:after|following) (?:termination|expiry)/i);
      if (survive) out.push({ text: plain(s).replace(/\s*\.$/, ''), clause: c.no, owner: ownerOf(s), recurrence: `${num(survive[1])} years after the contract ends`, kind: 'Survives' });
    }
  }
  return { effective: effective ? iso(effective) : null, termMonths, termEnd: termEnd ? iso(termEnd) : null, obligations: out };
};
