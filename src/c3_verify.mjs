// Candidate c3 = 1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---
// One command that re-runs every check quoted in notes/c3-analysis.md.
//   node c3_verify.mjs
import { rule } from './c3_run.mjs';
import { step } from './c3_abs.mjs';
import { macroBell } from './c3_macro.mjs';

export const WORD = '22002022022200200220020220020022200200200220022200202220020022002022002002220020020022002022002002220020020' + '2';
export const N0 = 1975700577069254261393123959451562008800234946348086n;
const units = d => d === '' ? '()' : '(' + d.slice(0, -1).split('0').map(x => x.length).join(',') + ')';
let allOk = true;
const say = (ok, text) => { allOk &&= ok; console.log((ok ? 'PASS  ' : 'FAIL  ') + text); };

// 1. The halting left tapes halt for every block size N = 1 mod 3 (macro rules; the
//    macro rules themselves are compared with the real machine by c3_macro.mjs check).
for (const T of ['110110', '11011010']) {
  let ok = true;
  for (let k = 0; k <= 300; k++) if (!macroBell(T, 4 + 3 * k).halt) ok = false;
  for (const N of [5, 6, 8, 9, 50, 51]) if (macroBell(T, N).halt) ok = false;
  say(ok, `left tape ${T} ${units(T)}: halts for N = 4, 7, ..., 904 and not for the other residues tried`);
}

// 2. The 107 bells before the halt: hand rules (c3_abs) = real machine (c3_run), all regular.
{
  let T = '', ok = true; const path = [units(T)];
  for (let i = 0; i < WORD.length - 1; i++) {
    const n = Number(WORD[i]), r = rule(T, n), s = step(T, n);
    if (r.halt || r.weird || s.T !== r.T || s.c !== r.c) { ok = false; break; }
    T = r.T; path.push(units(T));
  }
  say(ok && T === '11011010', `the 107-letter residue word leads from the empty left tape to 11011010 using only the regular hand rules, each equal to the real machine`);
  say(rule(T, 2).halt === true, `real machine: left tape 11011010 with n = 2 halts`);
  if (process.argv[2] === 'path') console.log(path.join(' '));
}

// 3. Replay from N0 with exact integers: residues must spell the word, divisions exact.
{
  let T = '', N = N0, ok = true, i = 0;
  for (; i < WORD.length - 1; i++) {
    const n = Number((N - 2n) % 3n);
    if (n !== Number(WORD[i])) { ok = false; break; }
    const s = step(T, n), num = 8n * N + BigInt(s.c);
    if (num % 3n !== 0n) { ok = false; break; }
    N = num / 3n; T = s.T;
  }
  const last = Number((N - 2n) % 3n);
  say(ok && T === '11011010' && last === 2, `from an empty left tape and N0 = ${N0}: 107 bells follow the word, then the left tape is 11011010 with n = 2 (block of ${N.toString().length} digits), so bell 108 halts`);
  say(N0 < 3n ** 108n, `N0 is below 3^108, and N0 + k*3^108 behaves the same`);
}

// 4. No shorter word halts: breadth-first over all left tapes reachable in < 108 bells.
{
  const t0 = Date.now();
  let level = new Set(['']), first = -1; const seen = new Set(['']);
  for (let L = 1; L <= 108 && first < 0; L++) {
    const nxt = new Set();
    for (const T of level) for (let n = 0; n < 3; n++) {
      const r = rule(T, n);
      if (r.halt) { first = L; continue; }
      if (r.weird) throw new Error('irregular in N');
      if (!seen.has(r.T)) { seen.add(r.T); nxt.add(r.T); }
    }
    level = nxt;
  }
  say(first === 108, `the first bell in which any residue word can halt is bell ${first} (${seen.size} left tapes searched, ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
console.log(allOk ? '# all checks passed' : '# SOME CHECKS FAILED');
