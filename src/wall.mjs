// Print the tape every time the head comes back to the leftmost (or rightmost)
// visited cell. Consecutive hits closer than `gap` steps are merged, keeping the first.
//
//   node wall.mjs <machine> <maxSteps> [L|R] [maxLines] [gap] [stateFilter]
import { parse, Sim } from './sim.mjs';

const [mstr, maxS, side = 'L', maxLinesS = '60', gapS = '1', stateF = ''] = process.argv.slice(2);
const tm = parse(mstr), max = Number(maxS), maxLines = Number(maxLinesS), gap = Number(gapS);
const s = new Sim(tm);
const { next, write, move } = tm, tape = s.tape;
let pos = s.pos, st = 0, lo = pos, hi = pos, k = 0, last = -Infinity, lines = 0, halted = false;
while (k < max && lines < maxLines) {
  const i = (st << 1) | tape[pos];
  const ns = next[i];
  if (ns === -2) { halted = true; break; }
  tape[pos] = write[i]; pos += move[i]; k++;
  if (ns < 0) { halted = true; break; }
  st = ns;
  if (pos < lo) lo = pos; else if (pos > hi) hi = pos;
  if (pos === (side === 'L' ? lo : hi)) {
    if (k - last >= gap && (!stateF || stateF.includes(String.fromCharCode(65 + st)))) {
      s.pos = pos; s.state = st; s.lo = lo; s.hi = hi; s.steps = k;
      console.log(String(k).padStart(13) + ' ' + s.show());
      lines++;
    }
    last = k;
  }
}
console.log(`# stopped at step ${k}, halted=${halted}, extent=${hi - lo + 1}`);
