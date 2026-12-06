// Generates PostgreSQL DDL for Option 1 and the 21 systems from the ERDs in src/systems/sNN-*/definition.ts,
// so the database, the ERD diagrams and the documentation can never drift apart.
//
//   npx tsx scripts/gen-schema.ts            -> writes ../database/migrations/002_system_schemas.sql
//                                               and ../database/tests/structure_smoke.sql
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SystemDefinition, ErdEntity, ErdAttr } from '../src/systems/types';

const here = dirname(fileURLToPath(import.meta.url));
const sysDir = join(here, '..', 'src', 'systems');
const dbDir = join(here, '..', '..', 'database');

const RESERVED = new Set(['user', 'order', 'group', 'check', 'default', 'end', 'from', 'limit', 'offset', 'table', 'desc', 'to', 'primary', 'references', 'all', 'analyse', 'analyze', 'and', 'any', 'as', 'asc', 'both', 'case', 'cast', 'column', 'constraint', 'create', 'current_date', 'current_time', 'current_user', 'distinct', 'do', 'else', 'except', 'false', 'for', 'foreign', 'grant', 'having', 'in', 'initially', 'intersect', 'into', 'leading', 'not', 'null', 'on', 'only', 'or', 'placing', 'returning', 'select', 'session_user', 'some', 'symmetric', 'then', 'trailing', 'true', 'union', 'unique', 'using', 'variadic', 'when', 'where', 'window', 'with']);
const id = (s: string) => { const n = s.toLowerCase(); return RESERVED.has(n) ? `"${n}"` : n; };
const fkType = (t: string) => (t === 'serial' ? 'integer' : t === 'bigserial' ? 'bigint' : t);
const isPk = (a: ErdAttr) => a.key === 'PK' || a.key === 'PK,FK';
const isFk = (a: ErdAttr) => a.key === 'FK' || a.key === 'PK,FK';

export interface Loaded { folder: string; schema: string; def: SystemDefinition }
export const loadAll = async (): Promise<Loaded[]> => {
  const folders = readdirSync(sysDir).filter((f) => /^s\d\d-/.test(f)).sort();
  const out: Loaded[] = [];
  for (const folder of folders) {
    const mod = await import(join(sysDir, folder, 'definition.ts'));
    const def = Object.values(mod).find((v): v is SystemDefinition => typeof v === 'object' && v !== null && 'erd' in (v as object)) as SystemDefinition;
    out.push({ folder, schema: folder.replace(/-/g, '_'), def });
  }
  return out;
};

const pkOf = (e: ErdEntity) => e.attrs.filter(isPk);

export const ddlFor = ({ schema, def }: Loaded) => {
  const lines: string[] = [`-- System ${def.num}: ${def.erd.entities.length} tables generated from the ERD`, `CREATE SCHEMA IF NOT EXISTS ${schema};`];
  const fks: string[] = [], idx: string[] = [], comments: string[] = [];
  const byName = Object.fromEntries(def.erd.entities.map((e) => [e.name, e]));
  for (const e of def.erd.entities) {
    const t = `${schema}.${id(e.name)}`;
    const pks = pkOf(e);
    const cols = e.attrs.map((a) => {
      const type = isFk(a) && a.key === 'PK,FK' ? fkType(a.type) : a.type;
      const single = pks.length === 1 && a.key === 'PK';
      return `  ${id(a.name)} ${type}${single ? ' PRIMARY KEY' : a.nullable ? '' : ' NOT NULL'}`;
    });
    if (pks.length > 1) cols.push(`  PRIMARY KEY (${pks.map((a) => id(a.name)).join(', ')})`);
    lines.push(`CREATE TABLE ${t} (\n${cols.join(',\n')}\n);`);
    for (const a of e.attrs) {
      if (isFk(a) && a.ref) {
        const parent = byName[a.ref];
        if (!parent) throw new Error(`${def.num} ${e.name}.${a.name} references unknown ${a.ref}`);
        const ppk = pkOf(parent);
        if (ppk.length !== 1) throw new Error(`${def.num} ${a.ref} has a composite key`);
        fks.push(`ALTER TABLE ${t} ADD CONSTRAINT fk_${e.name.toLowerCase()}_${a.name} FOREIGN KEY (${id(a.name)}) REFERENCES ${schema}.${id(parent.name)} (${id(ppk[0].name)});`);
        if (!(pks.length === 1 && a.key === 'PK')) idx.push(`CREATE INDEX ix_${schema}_${e.name.toLowerCase()}_${a.name} ON ${t} (${id(a.name)});`);
      }
      if (a.ai) comments.push(`COMMENT ON COLUMN ${t}.${id(a.name)} IS 'Written by an AI module of System ${def.num}; reviewed as described in its definition.';`);
    }
  }
  return [...lines, ...fks, ...idx, ...comments].join('\n');
};

// Structural smoke rows: three placeholder rows per table that respect every key, used only by the
// database test to prove each schema accepts inserts and enforces its foreign keys.
const sample = (a: ErdAttr, i: number): string => {
  const t = a.type.toLowerCase();
  if (t === 'serial' || t === 'bigserial' || t === 'int' || t === 'integer' || t === 'bigint' || t === 'smallint') return String(i);
  if (t.startsWith('numeric[]')) return `'{1,2,3}'`;
  if (t.startsWith('numeric')) { const m = t.match(/numeric\((\d+),(\d+)\)/); const whole = m ? Number(m[1]) - Number(m[2]) : 6; return whole >= 1 ? `${Math.min(i, 9)}.${'5'.padEnd(m ? Number(m[2]) : 1, '0')}` : '0.5'; }
  if (t === 'boolean') return i % 2 ? 'true' : 'false';
  if (t === 'date') return `DATE '2026-01-0${i}'`;
  if (t === 'timestamptz') return `TIMESTAMPTZ '2026-01-0${i} 09:00:00+00'`;
  if (t === 'jsonb') return `'{"sample": ${i}}'`;
  if (t === 'text[]') return `'{"a","b"}'`;
  if (t === 'uuid') return `'00000000-0000-4000-8000-00000000000${i}'`;
  if (t === 'point') return `'(5.6,-0.${i})'`;
  if (t.startsWith('char(')) { const n = Number(t.match(/\d+/)![0]); return `'${(n === 1 ? String.fromCharCode(64 + i) : `X${i}`).slice(0, n)}'`; }
  if (t.startsWith('varchar') || t === 'text') { const n = Number(t.match(/\d+/)?.[0] ?? 40); return `'${`X${i}`.slice(0, n)}'`; }
  throw new Error(`No sample for type ${a.type}`);
};
export const smokeFor = ({ schema, def }: Loaded) => {
  const byName = Object.fromEntries(def.erd.entities.map((e) => [e.name, e]));
  // insert parents before children
  const order: ErdEntity[] = []; const seen = new Set<string>();
  const visit = (e: ErdEntity) => { if (seen.has(e.name)) return; seen.add(e.name); e.attrs.filter((a) => isFk(a) && a.ref && a.ref !== e.name).forEach((a) => visit(byName[a.ref!])); order.push(e); };
  def.erd.entities.forEach(visit);
  return order.map((e) => {
    const rows = [1, 2, 3].map((i) => `(${e.attrs.map((a) => {
      if (isFk(a) && a.ref) { const p = pkOf(byName[a.ref])[0]; return sample(p, i); }
      return sample(a, i);
    }).join(', ')})`);
    return `INSERT INTO ${schema}.${id(e.name)} (${e.attrs.map((a) => id(a.name)).join(', ')}) VALUES\n  ${rows.join(',\n  ')};`;
  }).join('\n');
};

const main = async () => {
  const all = await loadAll();
  mkdirSync(join(dbDir, 'migrations'), { recursive: true }); mkdirSync(join(dbDir, 'tests'), { recursive: true });
  const head = `-- GENERATED by frontend/scripts/gen-schema.ts from the 22 ERD definitions (Option 1 and Systems 01–21). Do not edit by hand.\n-- One PostgreSQL schema per system keeps table names independent (e.g. each system's APP_USER).\n`;
  writeFileSync(join(dbDir, 'migrations', '002_system_schemas.sql'), head + 'BEGIN;\n\n' + all.map(ddlFor).join('\n\n') + '\n\nCOMMIT;\n');
  writeFileSync(join(dbDir, 'tests', 'structure_smoke.sql'), `-- GENERATED: placeholder rows that exercise every key and foreign key; run inside a transaction and rolled back.\n` + all.map(smokeFor).join('\n\n') + '\n');
  const tables = all.reduce((t, l) => t + l.def.erd.entities.length, 0);
  console.log(`Generated ${all.length} schemas, ${tables} tables`);
};
if (process.argv[1] && process.argv[1].endsWith('gen-schema.ts')) main();
