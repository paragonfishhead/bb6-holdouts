// Orbit of any bell start C(T, N) under the bell map, with exact integers.
// The transition for each (left tape, N mod 3) is taken from the real machine (c3_run.mjs).
//
//   node c3_orbit.mjs starts
//        where each start state of the machine first reaches a bell start, from a blank tape
//   node c3_orbit.mjs run <startN> <bells> [maxSeconds] [checkpoints] [startT]
//        follow the orbit; checkpoints is a comma list of bell-start indices (the start
//        itself is index 1) at which the left tape and the size of N are printed
import { rule } from './c3_run.mjs';
import { parse } from './sim.mjs';

const MACHINE = '1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---';
const units = T => '(' + (T.match(/1*0/g) ?? []).map(u => u.length - 1).join(',') + ')';
const [mode, ...args] = process.argv.slice(2);

if (mode === 'starts') {
  const { next, write, move } = parse(MACHINE);
  for (let s0 = 0; s0 < 6; s0++) {
    const SIZE = 1 << 16, tape = new Uint8Array(SIZE);
    let pos = SIZE >> 1, st = s0, lo = pos, hi = pos, k = 0, found = [];
    while (found.length < 2 && k < 1e6) {
      const i = (st << 1) | tape[pos];
      if (next[i] === -2) { found.push('halts'); break; }
      if (i === 10) {                                   // state F reads 0
        let blank = true;
        for (let p = pos + 1; p <= hi; p++) if (tape[p]) { blank = false; break; }
        if (blank) {
          let p = pos - 1, n = 0;
          while (tape[p] === 1) { p--; n++; }
          let a = lo; while (a <= p && tape[a] === 0) a++;
          let T = ''; for (let q = a; q <= p; q++) T += tape[q];
          found.push(`C(${T || 'empty'}, ${n}) at step ${k}`);
        }
      }
      tape[pos] = write[i]; pos += move[i]; st = next[i]; k++;
      if (pos < lo) lo = pos; else if (pos > hi) hi = pos;
    }
    console.log(`start state ${'ABCDEF'[s0]}: ${found.join(', then ')}`);
  }
} else if (mode === 'run') {
  let N = BigInt(args[0]);
  const BELLS = Number(args[1] ?? 1e5), MAXS = Number(args[2] ?? 60);
  const marks = new Set((args[3] ?? '').split(',').filter(Boolean).map(Number));
  let T = args[4] ?? '';
  const t0 = Date.now(), hist = [0, 0, 0];
  let firstOutside = 0, maxLen = 0, end = 'reached the bell limit', idx = 1;
  const show = () => console.log(`bell start ${idx}: left tape ${T || 'empty'} ${units(T)}, N has ${N.toString(2).length} bits, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  if (marks.has(1)) show();
  for (; idx <= BELLS; idx++) {
    const m = Number(N % 3n), n = (m + 1) % 3;            // n = (N-2) mod 3
    const r = rule(T, n);
    if (r.halt) { end = `HALTS in the bell that starts at index ${idx}: left tape ${T} ${units(T)}, n=${n}`; break; }
    if (r.weird) { end = `no clean rule at index ${idx}: left tape ${T}, n=${n}`; break; }
    if ((((2 * m + r.c) % 3) + 3) % 3 !== 0) { end = `non-integer block size at index ${idx}: model wrong`; break; }
    N = (8n * N + BigInt(r.c)) / 3n; T = r.T; hist[n]++;
    if (T.length > maxLen) maxLen = T.length;
    if (!firstOutside && !/^1*(10)*$/.test(T)) {
      firstOutside = idx;
      console.log(`first left tape outside the family 1^a (10)^b: after the bell that starts at index ${idx} (n=${n}); it is ${T} ${units(T)}`);
    }
    if (marks.has(idx + 1)) { idx++; show(); idx--; }
    if (idx % 50000 === 0 && (Date.now() - t0) / 1000 > MAXS) { end = `stopped by the time limit at index ${idx}`; break; }
  }
  console.log(`# ${end}`);
  console.log(`# bells done ${hist[0] + hist[1] + hist[2]}; residues n=0/1/2: ${hist.join('/')}; longest left tape ${maxLen}; ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
