// Candidate c3 = 1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---
// Bell-to-bell runs with the debris transition taken from the REAL machine:
// for each (debris T, n = (N-2) mod 3) seen, two real bells with small block sizes give
// the next debris and the constant c in N' = (8N + c)/3 (they must agree), cached.
//
//   node c3_run.mjs real <maxBells> [maxSeconds] [reportEvery]
//        the real trajectory from the blank tape (first bell start: empty debris, N = 15)
//   node c3_run.mjs mc <trials> <maxBells> [seed]
//        random residues instead of the real ones: how long until a halting case?
import { parse, rle } from './sim.mjs';

const tm = parse('1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---');
const { next, write, move } = tm;
const SIZE = 1 << 18, tape = new Uint8Array(SIZE), BASE = SIZE >> 1;

function bell(T, N) {
  const start = BASE - T.length - N;
  let lo = start, hi = BASE;
  for (let i = 0; i < T.length; i++) tape[start + i] = T.charCodeAt(i) & 1;
  tape.fill(1, start + T.length, BASE);
  let pos = BASE, st = 5, k = 0, out = null;
  for (;;) {
    const i = (st << 1) | tape[pos];
    const ns = next[i];
    if (ns === -2) { out = { halt: true, steps: k }; break; }
    if (i === 10 && k > 0) {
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

const cache = new Map();
export function rule(T, n) {
  const key = T + '|' + n;
  let r = cache.get(key);
  if (r) return r;
  const Na = 20 + n, Nb = 29 + n;
  const a = bell(T, Na), b = bell(T, Nb);
  if (a.halt && b.halt) r = { halt: true };
  else if (a.halt || b.halt || a.limit || b.limit || a.T !== b.T || b.N - a.N !== 24) r = { weird: true };
  else r = { T: a.T, c: 3 * a.N - 8 * Na };
  cache.set(key, r);
  return r;
}

const [mode, a1, a2, a3] = process.argv.slice(2);
if (mode === 'real') {
  const BELLS = Number(a1 ?? 1e5), MAXS = Number(a2 ?? 60), EVERY = Number(a3 ?? 1e4);
  const t0 = Date.now();
  let T = '', N = 15n, maxLen = 0, i = 0, end = 'reached the bell limit';
  const hist = [0, 0, 0];
  for (i = 1; i <= BELLS; i++) {
    const n = Number((N + 1n) % 3n);                 // (N-2) mod 3
    const r = rule(T, n);
    if (r.halt) { end = `HALTS in bell ${i}: debris [${rle(T)}] (${T}), n=${n}`; break; }
    if (r.weird) { end = `bell ${i}: no clean rule for debris [${rle(T)}], n=${n}`; break; }
    const num = 8n * N + BigInt(r.c);
    if (num % 3n !== 0n) { end = `bell ${i}: non-integer block size, model wrong`; break; }
    N = num / 3n; T = r.T; hist[n]++;
    if (T.length > maxLen) maxLen = T.length;
    if (i % EVERY === 0) {
      const secs = (Date.now() - t0) / 1000;
      console.log(`bell ${i}: N has about ${Math.round(i * Math.log10(8 / 3))} digits, debris length ${T.length}, longest ${maxLen}, rules ${cache.size}, ${secs.toFixed(0)}s`);
      if (secs > MAXS) { end = `stopped by the time limit after bell ${i}`; break; }
    }
  }
  console.log(`# ${end}`);
  console.log(`# residues n=0/1/2: ${hist.join('/')}; longest debris ${maxLen}; rules cached ${cache.size}; ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  if (end.startsWith('HALTS')) console.log(`# block size N at that bell start has ${N.toString().length} digits; N mod 1000 = ${N % 1000n}`);
} else if (mode === 'mc') {
  const TRIALS = Number(a1 ?? 20), MAXB = Number(a2 ?? 1e6);
  let seed = Number(a3 ?? 12345) >>> 0;
  const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; };
  const t0 = Date.now(), times = [];
  let censored = 0, weird = 0;
  for (let t = 0; t < TRIALS; t++) {
    let T = '', i = 0, done = false;
    for (i = 1; i <= MAXB; i++) {
      const n = rnd() % 3, r = rule(T, n);
      if (r.halt) { times.push(i); done = true; break; }
      if (r.weird) { weird++; done = true; break; }
      T = r.T;
    }
    if (!done) censored++;
  }
  times.sort((x, y) => x - y);
  console.log(`# ${TRIALS} random runs, limit ${MAXB} bells: halted ${times.length}, not halted ${censored}, weird ${weird}, ${((Date.now() - t0) / 1000).toFixed(0)}s, rules cached ${cache.size}`);
  if (times.length) console.log(`# bells until halt: min ${times[0]}, median ${times[times.length >> 1]}, max ${times[times.length - 1]}, mean ${Math.round(times.reduce((x, y) => x + y, 0) / times.length)}`);
}
