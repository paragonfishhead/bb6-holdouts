// Check the hand-derived debris machine (c3_abs.mjs) against the real machine.
// For every debris string reachable under any residue word (breadth first, up to a
// limit) and every residue, simulate two real bells with different N and compare the
// resulting left tape and block size with what step() predicts.
//
//   node c3_abs_check.mjs [maxDebris] [maxSeconds]
import { parse, rle } from './sim.mjs';
import { runFrom } from './from.mjs';
import { step } from './c3_abs.mjs';

const tm = parse('1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---');
const MAXD = Number(process.argv[2] ?? 300), MAXS = Number(process.argv[3] ?? 120);
const t0 = Date.now();

// One real bell: from  T 1^N <F> 0^inf  to the next F0 with a blank right side.
function bell(T, N) {
  let left = T + '1'.repeat(N), right = '';
  for (let hop = 0; hop < 50; hop++) {
    const r = runFrom(tm, left, 'F', right, ['F0'], 4e9, true, 1 << 22);
    if (r.kind !== 'event') return { kind: r.kind };
    if (r.right.replace(/0/g, '') === '') {
      const n = r.left.length - r.left.replace(/1+$/, '').length;
      return { kind: 'ok', T: r.left.slice(0, r.left.length - n), N: n };
    }
    left = r.left; right = r.right;
  }
  return { kind: 'limit' };
}

const seen = new Set(['']), queue = [''];
let checked = 0, bad = 0, odd = 0, halts = 0, maxk = 1;
while (queue.length && seen.size < MAXD && (Date.now() - t0) / 1000 < MAXS) {
  const T = queue.shift();
  for (let n = 0; n < 3; n++) {
    const p = step(T, n);
    if (p.halt) { halts++; console.log(`HALT predicted: [${rle(T)}] n=${n}`); continue; }
    if (p.odd) { odd++; console.log(`ODD: [${rle(T)}] n=${n}: ${p.odd}`); continue; }
    maxk = Math.max(maxk, p.k);
    for (const k of [20, 33]) {
      const N = 2 + n + 3 * k;                      // (N-2) mod 3 = n
      const r = bell(T, N);
      const want = (8 * N + p.c) / 3;
      checked++;
      if (r.kind !== 'ok' || r.T !== p.T || r.N !== want) {
        bad++;
        if (bad <= 10) console.log(`MISMATCH [${rle(T)}] n=${n} N=${N}: real ${r.kind} [${rle(r.T ?? '')}] ${r.N}, predicted [${rle(p.T)}] ${want}`);
      }
    }
    if (!seen.has(p.T)) { seen.add(p.T); queue.push(p.T); }
  }
}
console.log(`# ${seen.size} debris strings, ${checked} real bells compared, ${bad} mismatches, ${odd} uncovered cases, ${halts} predicted halts, deepest R list ${maxk}, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
