// Count how often each transition fires, then print the tape each time one of the
// chosen (rare) transitions fires. Rare transitions usually mark the "events" of a machine.
//
//   node rare.mjs <machine> <maxSteps>                      -> usage counts only
//   node rare.mjs <machine> <maxSteps> <A0,B1,...> [maxLines] [width]
import { parse, Sim } from './sim.mjs';

const [mstr, maxS, pick = '', maxLinesS = '60', widthS = '300'] = process.argv.slice(2);
const tm = parse(mstr), max = Number(maxS), maxLines = Number(maxLinesS), width = Number(widthS);
const want = new Set(pick.split(',').filter(Boolean).map(t => 2 * (t.charCodeAt(0) - 65) + Number(t[1])));
const s = new Sim(tm);
const { next, write, move } = tm, tape = s.tape;
const count = new Float64Array(2 * tm.n);
let pos = s.pos, st = 0, lo = pos, hi = pos, k = 0, lines = 0, halted = false;
while (k < max && lines < maxLines) {
  const i = (st << 1) | tape[pos];
  const ns = next[i];
  if (ns === -2) { halted = true; break; }
  if (want.has(i)) {
    s.pos = pos; s.state = st; s.lo = lo; s.hi = hi; s.steps = k;
    console.log(String(k).padStart(13) + ' ' + s.show().slice(0, width));
    lines++;
  }
  count[i]++;
  tape[pos] = write[i]; pos += move[i]; k++;
  if (ns < 0) { halted = true; break; }
  st = ns;
  if (pos < lo) lo = pos; else if (pos > hi) hi = pos;
}
const names = [...count].map((c, i) => String.fromCharCode(65 + (i >> 1)) + (i & 1) + ':' + c);
console.log(`# steps ${k}, halted=${halted}, extent=${hi - lo + 1}`);
console.log('# usage ' + names.join(' '));
