// Shared text utilities (tokenising and TF-IDF cosine similarity) for NLP-style modules.

const STOP = new Set('a an the of to in is are be and or for on with as by that this it its from at which what when how why do does can i you we they there their than then so if not no into also each any all one our your will have has had was were been being he she his her them us my me who whom able etc per via'.split(' '));

export const tokens = (t: string) => t.toLowerCase().replace(/[^a-z0-9+#. ]/g, ' ').split(/\s+/)
  .map((w) => w.replace(/^\.+|\.+$/g, '')).filter((w) => w.length > 1 && !STOP.has(w))
  .map((w) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(ing|ed|s)$/, '') : w));

export const tfidfSimilarity = (docs: string[]) => {
  const toks = docs.map(tokens);
  const df: Record<string, number> = {};
  toks.forEach((d) => new Set(d).forEach((w) => { df[w] = (df[w] ?? 0) + 1; }));
  const idf = (w: string) => Math.log((1 + toks.length) / (1 + (df[w] ?? 0))) + 1;
  const vec = (ws: string[]) => { const v: Record<string, number> = {}; ws.forEach((w) => { v[w] = (v[w] ?? 0) + 1; }); Object.keys(v).forEach((w) => { v[w] *= idf(w); }); return v; };
  const vs = toks.map(vec);
  const norm = (v: Record<string, number>) => Math.sqrt(Object.values(v).reduce((s, x) => s + x * x, 0)) || 1;
  return (i: number, j: number) => Object.keys(vs[i]).reduce((s, w) => s + vs[i][w] * (vs[j][w] ?? 0), 0) / (norm(vs[i]) * norm(vs[j]));
};
