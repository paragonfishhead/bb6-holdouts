// Candidate c3 = 1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---
// Find the smallest block size N0 for which the bell start  0^inf 1^N0 <F> 0^inf
// (empty debris) follows a given residue word, by fixing one base-3 digit of N0 per
// bell. Then replay it with exact arithmetic and report how it ends.
//
//   node c3_seed.mjs <word>         word = residues n = (N-2) mod 3, one per bell
import { rule } from './c3_run.mjs';

const word = process.argv[2];
// Run up to `bells` bells from (empty, N0); return how many matched the word.
function follow(N0, bells) {
  let T = '', N = N0;
  for (let i = 0; i < bells; i++) {
    const n = Number((((N - 2n) % 3n) + 3n) % 3n);
    if (n !== Number(word[i])) return { matched: i };
    const r = rule(T, n);
    if (r.halt) return { matched: i + 1, halt: true, T, N };
    if (r.weird) throw new Error('no clean rule');
    N = (8n * N + BigInt(r.c)) / 3n; T = r.T;
  }
  return { matched: bells, T, N };
}
let a = 0n, pow = 1n;
for (let k = 1; k <= word.length; k++) {
  let found = false;
  for (let d = 0n; d < 3n; d++) {
    const cand = a + d * pow;
    if (follow(cand + 3n * pow * 5n, k).matched === k) { a = cand; found = true; break; }  // shifted so N is never tiny
  }
  if (!found) throw new Error('no digit works at bell ' + k);
  pow *= 3n;
}
// a is N0 mod 3^L. Use the smallest representative that is at least 20.
let N0 = a; while (N0 < 20n) N0 += pow;
const res = follow(N0, word.length);
console.log(`word length ${word.length}; N0 = ${N0}`);
console.log(`N0 has ${N0.toString().length} digits; any N0 + k*3^${word.length} follows the same word`);
console.log(res.halt ? `HALTS in bell ${res.matched}: debris ${res.T}, block size has ${res.N.toString().length} digits`
  : `no halt after ${res.matched} bells; debris ${res.T}`);
