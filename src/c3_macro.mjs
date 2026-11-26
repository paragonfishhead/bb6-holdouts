// Candidate c3 = 1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---
// The machine rewritten as 14 "macro" rules, and a check that the macro machine and
// the real machine agree bell for bell (same tape, same number of steps).
//
// A configuration is (left, state, right): `left` is the tape left of the head read
// left to right, `right` starts at the head cell. Outside both everything is 0.
// Macro states: B on a 0 (rules B*), A (rules A*), E (rules E*).
//
//   node c3_macro.mjs check [cases] [seed]   compare with the real machine
//   node c3_macro.mjs show <debris> <N>      print the macro steps of one bell
import { parse, rle } from './sim.mjs';
import { runFrom } from './from.mjs';

// [name, state, left suffix, right prefix, new left suffix, new state, new right prefix, steps]
export const RULES = [
  ['B1', 'B', '0',   '0',    '1',   'A', '1',    2],
  ['B2', 'B', '01',  '0',    '',    'B', '001',  2],
  ['B3', 'B', '011', '0',    '',    'B', '0011', 7],
  ['B4', 'B', '111', '0',    '01',  'E', '10',   7],
  ['A1', 'A', '',    '10',   '11',  'A', '',     2],
  ['A2', 'A', '',    '110',  '111', 'E', '',     3],
  ['A3', 'A', '',    '111',  '11',  'HALT', '1', 2],
  ['A4', 'A', '',    '00',   '1',   'B', '0',    1],
  ['A5', 'A', '',    '01',   '',    'E', '10',   2],
  ['E1', 'E', '',    '1001', '01',  'E', '10',   4],
  ['E2', 'E', '',    '101',  '01',  'A', '1',    2],
  ['E3', 'E', '',    '11',   '',    'B', '00',   2],
  ['E4', 'E', '',    '1000', '011', 'B', '0',    3],
  ['E5', 'E', '',    '0',    '0',   'A', '',     1],
];
const pad = (s, n, left) => left ? '0'.repeat(Math.max(0, n - s.length)) + s : s + '0'.repeat(Math.max(0, n - s.length));

// One macro step. Returns the rule used, or null if none applies (never happens).
export function macroStep(c) {
  for (const [name, st, ls, rp, nl, ns, nr, steps] of RULES) {
    if (c.state !== st) continue;
    const L = pad(c.left, ls.length, true), R = pad(c.right, rp.length, false);
    if (!L.endsWith(ls) || !R.startsWith(rp)) continue;
    c.left = L.slice(0, L.length - ls.length) + nl;
    c.right = nr + R.slice(rp.length);
    c.state = ns; c.steps += steps;
    return name;
  }
  return null;
}
const trimL = s => s.replace(/^0+/, ''), trimR = s => s.replace(/0+$/, '');

// One bell with macro rules: from  T 1^N <F> 0^inf  to the next  T' 1^N' <F> 0^inf.
export function macroBell(T, N, log) {
  // F0: write 1, move right, state E (1 step)
  const c = { left: T + '1'.repeat(N + 1), state: 'E', right: '', steps: 1 };
  for (let i = 0; i < 1e7; i++) {
    // bell end: A facing 11 then blank is  .. <A> 11 0^inf  ->  .. 11 <F> 0^inf  (2 steps)
    if (c.state === 'A' && trimR(c.right) === '11') {
      const left = trimL(c.left) + '11';
      const n = left.length - left.replace(/1+$/, '').length;
      return { T: left.slice(0, left.length - n), N: n, steps: c.steps + 2 };
    }
    const name = macroStep(c);
    if (log) log(name, c);
    if (!name) return { stuck: true };
    if (c.state === 'HALT') return { halt: true, steps: c.steps };
  }
  return { limit: true };
}

const tm = parse('1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---');
function realBell(T, N) {
  let left = T + '1'.repeat(N), right = '', steps = 0;
  for (let hop = 0; hop < 200; hop++) {
    const r = runFrom(tm, left, 'F', right, ['F0'], 2e9, true, 1 << 20);
    steps += r.steps;
    if (r.kind === 'halt') return { halt: true, steps };
    if (r.kind !== 'event') return { limit: true };
    if (r.right.replace(/0/g, '') === '') {
      const n = r.left.length - r.left.replace(/1+$/, '').length;
      return { T: r.left.slice(0, r.left.length - n), N: n, steps };
    }
    left = r.left; right = r.right;
  }
  return { limit: true };
}

const [mode, a1, a2] = process.argv.slice(2);
if (mode === 'check') {
  const CASES = Number(a1 ?? 2000); let seed = Number(a2 ?? 2026) >>> 0;
  const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; };
  let bad = 0, halts = 0, ok = 0;
  for (let i = 0; i < CASES; i++) {
    // any left tape at all (random bits ending in 0, or empty), any block size from 2
    const len = rnd() % 14; let T = '';
    for (let k = 0; k < len; k++) T += rnd() % 2;
    T = T.replace(/^0+/, ''); if (T && !T.endsWith('0')) T += '0';
    const N = 2 + rnd() % 60;
    const m = macroBell(T, N), r = realBell(T, N);
    const same = (m.halt && r.halt && m.steps === r.steps) || (!m.halt && !r.halt && m.T === r.T && m.N === r.N && m.steps === r.steps);
    if (!same) { bad++; if (bad <= 5) console.log(`MISMATCH T=${T} N=${N}: macro ${JSON.stringify(m)} real ${JSON.stringify(r)}`); }
    else if (m.halt) halts++; else ok++;
  }
  console.log(`# ${CASES} random bells (arbitrary left tapes): ${ok} agree (tape and step count), ${halts} agree on halting, ${bad} mismatches`);
} else if (mode === 'show') {
  const out = macroBell(a1 === '-' ? '' : a1, Number(a2), (name, c) =>
    console.log(`${String(name).padEnd(3)} ${String(c.steps).padStart(7)}  ${rle(trimL(c.left))} <${c.state}> ${rle(trimR(c.right))}`.slice(0, 170)));
  console.log(JSON.stringify(out));
}
