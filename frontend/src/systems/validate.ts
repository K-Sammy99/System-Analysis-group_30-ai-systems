import type { SystemDefinition } from './types';

/**
 * Consistency checks run by the test suite (and shown on the environment page in development):
 * - DFD Level 1 balances with Level 0: every context flow reappears with the same entity, direction and label.
 * - Every DFD 1 flow connects known nodes; every process has an input and an output; stores are read or written.
 * - Every ERD foreign key points at an existing entity and is backed by a relationship, and vice versa.
 * - Every use case has an actor or is the target of an include/extend.
 * - The deck has exactly 13 speaker notes, all distinct.
 */
export const validateSystem = (d: SystemDefinition): string[] => {
  const issues: string[] = [];
  const ents = new Set(d.dfd0.entities.map((e) => e.id));
  const procs = new Set(d.dfd1.processes.map((p) => p.id));
  const stores = new Set(d.dfd1.stores.map((s) => s.id));

  // DFD 0 flows touch the single process "0" and a known entity
  d.dfd0.flows.forEach((f) => {
    const ext = f.from === '0' ? f.to : f.from;
    if (!(f.from === '0' || f.to === '0')) issues.push(`DFD0 flow "${f.label}" does not touch process 0`);
    if (!ents.has(ext)) issues.push(`DFD0 flow "${f.label}" uses unknown entity ${ext}`);
  });
  d.dfd0.entities.forEach((e) => {
    if (!d.dfd0.flows.some((f) => f.from === e.id) || !d.dfd0.flows.some((f) => f.to === e.id))
      issues.push(`DFD0 entity ${e.name} needs both an input and an output flow`);
  });

  // Balance
  d.dfd0.flows.forEach((f) => {
    const inbound = f.to === '0';
    const ext = inbound ? f.from : f.to;
    const ok = d.dfd1.flows.some((g) => g.label === f.label && (inbound ? g.from === ext && procs.has(g.to) : g.to === ext && procs.has(g.from)));
    if (!ok) issues.push(`DFD1 is unbalanced: context flow "${f.label}" (${inbound ? ext + ' → 0' : '0 → ' + ext}) is missing`);
  });
  d.dfd1.flows.forEach((g) => {
    const known = (id: string) => ents.has(id) || procs.has(id) || stores.has(id);
    if (!known(g.from) || !known(g.to)) issues.push(`DFD1 flow "${g.label}" has unknown node`);
    if (stores.has(g.from) && stores.has(g.to)) issues.push(`DFD1 flow "${g.label}" connects two stores`);
    if ((ents.has(g.from) && stores.has(g.to)) || (stores.has(g.from) && ents.has(g.to))) issues.push(`DFD1 flow "${g.label}" connects an entity to a store`);
    if (ents.has(g.from) && ents.has(g.to)) issues.push(`DFD1 flow "${g.label}" connects two entities`);
    if (ents.has(g.from) || ents.has(g.to)) {
      const ext = ents.has(g.from) ? g.from : g.to;
      const inbound = ents.has(g.from);
      if (!d.dfd0.flows.some((f) => f.label === g.label && (inbound ? f.from === ext : f.to === ext)))
        issues.push(`DFD1 external flow "${g.label}" does not appear on the context diagram`);
    }
  });
  d.dfd1.processes.forEach((p) => {
    if (!d.dfd1.flows.some((f) => f.to === p.id)) issues.push(`Process ${p.id} has no input`);
    if (!d.dfd1.flows.some((f) => f.from === p.id)) issues.push(`Process ${p.id} has no output`);
  });
  d.dfd1.stores.forEach((s) => {
    if (!d.dfd1.flows.some((f) => f.to === s.id)) issues.push(`Store ${s.id} is never written`);
    if (!d.dfd1.flows.some((f) => f.from === s.id)) issues.push(`Store ${s.id} is never read`);
  });

  // ERD
  const names = new Set(d.erd.entities.map((e) => e.name));
  d.erd.entities.forEach((e) => {
    if (!e.attrs.some((a) => a.key?.includes('PK'))) issues.push(`ERD ${e.name} has no primary key`);
    e.attrs.filter((a) => a.key?.includes('FK')).forEach((a) => {
      if (!a.ref || !names.has(a.ref)) issues.push(`ERD ${e.name}.${a.name} references unknown entity ${a.ref}`);
      else if (!d.erd.relations.some((r) => r.child === e.name && r.parent === a.ref && r.via === a.name))
        issues.push(`ERD ${e.name}.${a.name} has no relationship drawn`);
    });
  });
  d.erd.relations.forEach((r) => {
    const child = d.erd.entities.find((e) => e.name === r.child);
    if (!names.has(r.parent) || !child) issues.push(`ERD relation ${r.label} uses unknown entity`);
    else if (!child.attrs.some((a) => a.name === r.via && a.key?.includes('FK') && a.ref === r.parent))
      issues.push(`ERD relation ${r.parent} ${r.label} ${r.child} is not backed by FK ${r.via}`);
  });

  // Use case
  const ucIds = new Set(d.useCase.cases.map((c) => c.id));
  const actorIds = new Set(d.useCase.actors.map((a) => a.id));
  d.useCase.cases.forEach((c) => {
    c.actors.forEach((a) => { if (!actorIds.has(a)) issues.push(`Use case ${c.name} has unknown actor ${a}`); });
    if (!c.actors.length && !d.useCase.relations.some((r) => r.to === c.id || r.from === c.id)) issues.push(`Use case ${c.name} is not connected`);
  });
  d.useCase.relations.forEach((r) => { if (!ucIds.has(r.from) || !ucIds.has(r.to)) issues.push(`Use-case relation ${r.from}→${r.to} unknown`); });

  // Content
  if (d.aiModules.length !== 4) issues.push('Exactly four AI modules are required');
  if (d.speakerNotes.length !== 13) issues.push(`Deck needs 13 speaker notes, found ${d.speakerNotes.length}`);
  if (new Set(d.speakerNotes).size !== d.speakerNotes.length) issues.push('Speaker notes repeat');
  const weeks = d.timeline.reduce((m, t) => Math.max(m, t.end), 0);
  if (weeks !== 12) issues.push(`Timeline must span 12 weeks, spans ${weeks}`);
  return issues;
};
