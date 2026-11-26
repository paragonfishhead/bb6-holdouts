// Follow a residue word from a given debris and print the debris after each bell as a
// sequence of units 1^a 0 (transitions taken from the real machine, see c3_run.mjs).
//   node c3_path.mjs <word> [startDebris]
import { rule } from './c3_run.mjs';
const units = d => d === '' ? '()' : '(' + d.slice(0, -1).split('0').map(x => x.length).join(',') + ')';
let T = process.argv[3] ?? '';
const w = process.argv[2];
let line = units(T);
for (let i = 0; i < w.length; i++) {
  const r = rule(T, Number(w[i]));
  if (r.halt) { line += ` -${w[i]}-> HALT`; break; }
  if (r.weird) { line += ` -${w[i]}-> ???`; break; }
  T = r.T; line += ` -${w[i]}-> ${units(T)}`;
}
console.log(line.replace(/ -/g, '\n   -'));
