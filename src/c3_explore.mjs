// Candidate c3 = 1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---
// Fast breadth-first search over every left tape ("debris") reachable from the empty
// one under ANY sequence of residues n = (N-2) mod 3, using the real machine.
// Each (debris, n) is run for two block sizes; they must agree on the new debris and
// differ by exactly 8*(difference)/3 in the new block size, otherwise it is reported.
//
//   node c3_explore.mjs [maxDebris] [maxSeconds] [dumpFile]
import { parse, rle } from './sim.mjs';
import { step } from './c3_abs.mjs';
import { writeFileSync } from 'node:fs';

const tm = parse('1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---');
const { next, write, move } = tm;
const MAXD = Number(process.argv[2] ?? 20000), MAXS = Number(process.argv[3] ?? 100), DUMP = process.argv[4];
const t0 = Date.now();
const SIZE = 1 << 18, tape = new Uint8Array(SIZE), BASE = SIZE >> 1;

// One real bell from  T 1^N <F> 0^inf  to the next F0 that has a blank right side.
function bell(T, N) {
  const start = BASE - T.length - N;
  let lo = start, hi = BASE;
  for (let i = 0; i < T.length; i++) tape[start + i] = T.charCodeAt(i) & 1;
  tape.fill(1, start + T.length, BASE);
  let pos = BASE, st = 5, k = 0, out = null;
  for (;;) {
    const i = (st << 1) | tape[pos];
    const ns = next[i];
    if (ns === -2) { out = { halt: true }; break; }
    if (i === 10 && k > 0) {                       // F reads 0
      let blank = true;
      for (let p = pos + 1; p <= hi; p++) if (tape[p]) { blank = false; break; }
      if (blank) {
        let p = pos - 1, n = 0;
        while (tape[p] === 1) { p--; n++; }
        let a = lo; while (a <= p && tape[a] === 0) a++;
        let s = ''; for (let q = a; q <= p; q++) s += tape[q];
        out = { T: s, N: n }; break;
      }
    }
    tape[pos] = write[i]; pos += move[i]; k++;
    if (pos < lo) lo = pos; else if (pos > hi) hi = pos;
    if (pos < 4 || pos > SIZE - 4 || k > 5e7) { out = { limit: true }; break; }
    st = ns;
  }
  tape.fill(0, lo, hi + 1);
  return out;
}

const seen = new Map([['', '']]);            // debris -> residue word that reaches it
const queue = [''];
let qi = 0, cases = 0, covered = 0, disagree = 0;
const halts = [], weird = [], uncovered = [];
while (qi < queue.length && seen.size < MAXD && (Date.now() - t0) / 1000 < MAXS) {
  const T = queue[qi++];
  for (let n = 0; n < 3; n++) {
    cases++;
    const Na = 20 + n, Nb = 29 + n;
    const a = bell(T, Na), b = bell(T, Nb);
    if (a.halt || b.halt) { halts.push(`[${rle(T)}] n=${n} word "${seen.get(T)}" (halts for N=${Na}: ${!!a.halt}, N=${Nb}: ${!!b.halt})`); continue; }
    if (a.limit || b.limit || a.T !== b.T || b.N - a.N !== 24) { weird.push(`[${rle(T)}] n=${n}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); continue; }
    const p = step(T, n);
    if (p.T === undefined) { if (uncovered.length < 40) uncovered.push(`[${rle(T)}] n=${n} -> [${rle(a.T)}] c=${3 * a.N - 8 * Na}`); }
    else { covered++; if (p.T !== a.T || 8 * Na + p.c !== 3 * a.N) disagree++; }
    if (!seen.has(a.T)) { seen.set(a.T, seen.get(T) + n); queue.push(a.T); }
  }
}
const byLen = new Map();
for (const d of seen.keys()) byLen.set(d.length, (byLen.get(d.length) ?? 0) + 1);
console.log(`# ${cases} cases over ${seen.size} debris strings in ${((Date.now() - t0) / 1000).toFixed(0)}s; unexplored: ${queue.length - qi}`);
console.log(`# halting: ${halts.length}; not regular in N: ${weird.length}; covered by the hand rules: ${covered} (disagreeing: ${disagree})`);
halts.slice(0, 20).forEach(h => console.log('HALT ' + h));
weird.slice(0, 10).forEach(h => console.log('WEIRD ' + h));
uncovered.slice(0, 40).forEach(h => console.log('UNCOVERED ' + h));
console.log('# debris count by length: ' + [...byLen].sort((a, b) => a[0] - b[0]).map(([l, c]) => l + ':' + c).join(' '));
if (DUMP) writeFileSync(DUMP, [...seen].map(([d, w]) => d + ' ' + w).join('\n'));
