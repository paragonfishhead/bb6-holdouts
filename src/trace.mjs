// Print the configuration at every turnaround of the head (each time the direction of
// motion changes), starting from an arbitrary configuration, until an event transition
// fires for the second time (or the machine halts / the limit is hit).
//
//   node trace.mjs <machine> <left> <state> <right> <event> [maxLines] [mode]
//
// mode: turns (default) | all (every step) | zero (each time the head reads a 0)
import { parse, rle } from './sim.mjs';
import { expand } from './from.mjs';

const [mstr, leftSpec, state, rightSpec, ev = 'F0', maxLinesS = '400', mode = 'turns'] = process.argv.slice(2);
const tm = parse(mstr), { next, write, move } = tm;
const size = 1 << 22, tape = new Uint8Array(size);
const L = expand(leftSpec), R = expand(rightSpec);
let pos = size >> 1;
for (let i = 0; i < L.length; i++) tape[pos - L.length + i] = +L[i];
for (let i = 0; i < R.length; i++) tape[pos + i] = +R[i];
let lo = pos - L.length, hi = pos + Math.max(R.length, 1) - 1;
const evi = 2 * (ev.charCodeAt(0) - 65) + Number(ev[1]);
let st = state.charCodeAt(0) - 65, k = 0, lastDir = 0, lines = 0;
const maxLines = Number(maxLinesS);
const show = () => {
  let a = lo, b = hi;
  while (a < pos && tape[a] === 0) a++;
  while (b > pos && tape[b] === 0) b--;
  let l = '', r = '';
  for (let p = a; p < pos; p++) l += tape[p];
  for (let p = pos; p <= b; p++) r += tape[p];
  return `${String(k).padStart(9)}  ${rle(l)} <${String.fromCharCode(65 + st)}> ${rle(r)}`;
};
while (lines < maxLines) {
  const i = (st << 1) | tape[pos];
  const ns = next[i];
  if (ns === -2) { console.log(show() + '   HALT'); break; }
  if (i === evi && k > 0) { console.log(show() + '   EVENT'); break; }
  const dir = move[i];
  if (mode === 'all' || (mode === 'turns' && dir !== lastDir) || (mode === 'zero' && tape[pos] === 0)) { console.log(show()); lines++; }
  lastDir = dir;
  tape[pos] = write[i]; pos += dir; k++;
  if (pos < lo) lo = pos; else if (pos > hi) hi = pos;
  st = ns;
}
