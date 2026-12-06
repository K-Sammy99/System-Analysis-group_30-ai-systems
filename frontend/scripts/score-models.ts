// Scores model files with the browser's scoring code (src/systems/model.ts); used by the backend
// parity test to prove the API and the browser give the same answers.
//   echo '[{"file":"...json","x":{...}}]' | npx tsx scripts/score-models.ts
import { readFileSync } from 'node:fs';
import { predictLinear, predictLogistic, type LinearModel } from '../src/systems/model';

const input = JSON.parse(readFileSync(0, 'utf8')) as { file: string; x: Record<string, number> }[];
const out = input.map(({ file, x }) => {
  const m = JSON.parse(readFileSync(file, 'utf8')) as LinearModel;
  return m.threshold !== undefined ? { probability: predictLogistic(m, x).p } : { prediction: predictLinear(m, x).y };
});
process.stdout.write(JSON.stringify(out));
