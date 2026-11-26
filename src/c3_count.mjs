// Count, for each length L, the residue words of length L that lead from the empty
// debris to a halt exactly at bell L (no halt earlier). With independent uniformly
// random residues the chance of halting at bell L is count / 3^L.
//   node c3_count.mjs [maxLength] [maxSeconds]
import { rule } from './c3_run.mjs';
const MAXL = Number(process.argv[2] ?? 130), MAXS = Number(process.argv[3] ?? 120);
const t0 = Date.now();
let dist = new Map([['', 1]]);
let cum = 0;
for (let L = 1; L <= MAXL; L++) {
  const nxt = new Map();
  let halts = 0;
  for (const [T, cnt] of dist) for (let n = 0; n < 3; n++) {
    const r = rule(T, n);
    if (r.halt) { halts += cnt; continue; }
    if (r.weird) throw new Error('weird case at ' + T + ' n=' + n);
    nxt.set(r.T, (nxt.get(r.T) ?? 0) + cnt);
  }
  dist = nxt;
  const p = halts / Math.pow(3, L); cum += p;
  if (halts > 0 || L % 20 === 0) console.log(`L=${L}: debris states ${dist.size}, halting words ${halts.toExponential(3)}, chance ${p.toExponential(3)}, cumulative ${cum.toExponential(3)}`);
  if ((Date.now() - t0) / 1000 > MAXS) { console.log('# time limit'); break; }
}
