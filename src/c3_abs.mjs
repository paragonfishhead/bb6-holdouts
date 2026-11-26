// Candidate c3 = 1RB1RD_1LC0LE_1RA0LB_1RA1RF_0RA0RC_1RE---
// The "debris machine": what one bell does to the left tape, worked out by hand
// (see notes/proof-sketch.md) instead of measured.
//
// A bell start is   0^inf T 1^N <F> 0^inf   with T empty or ending in 0.
// With n = (N-2) mod 3 and M = 3 + 4(N-2-n)/3 the machine reaches
//     T 1^n <B> 0 (01)^M 1
// and from there everything is decided by T and n alone. The state of the debris
// machine is (T1, R) meaning   T1 <B> 0 R   with
//     R = (01)^j1 1 (01)^j2 1 ... (01)^jk 1,   the last exponent being M + off.
//
// step(T, n) returns one of
//   { T, c, k }     next left tape, and N' = (8N + c)/3;  k = deepest R list seen
//   { halt: true }  the machine halts (state F reads a 1)
//   { odd: why }    a case the hand analysis does not cover
export function step(T, n) {
  let T1 = T + '1'.repeat(n);
  const js = [];          // concrete exponents j1..j(k-1)
  let off = 0;            // last exponent is M + off
  let maxk = 1;
  const tail = (s, w) => ('000' + s).endsWith(w);
  const cut = (s, k) => s.slice(0, Math.max(0, s.length - k));
  const afin = (Tl) => {
    // Tl 1 <A> 1 R
    while (js.length) {
      const j1 = js.shift();
      if (js.length) {
        const j2 = js[0];
        if (j2 === 0) return { halt: true };
        if (j2 === 1) return { odd: 'second exponent is 1' };
        js[0] = j2 - 2;
      } else off -= 2;
      Tl += '1'.repeat(2 * j1 + 4) + '0';
    }
    const stripped = Tl.length - Tl.replace(/1+$/, '').length;
    Tl = cut(Tl, stripped);
    Tl = Tl.replace(/^0+/, '');
    return { T: Tl, c: -8 * n + 11 + 6 * off + 3 * stripped, k: maxk };
  };
  for (;;) {
    if (tail(T1, '0')) return afin(cut(T1, 1));
    if (tail(T1, '01')) { if (js.length) js[0]++; else off++; T1 = cut(T1, 2); continue; }
    if (tail(T1, '011')) { js.unshift(1); maxk = Math.max(maxk, js.length + 1); T1 = cut(T1, 3); continue; }
    // ends in 111
    if (!js.length) { off += 4; T1 = cut(T1, 3); continue; }
    const j1 = js.shift();
    return afin(cut(T1, 3) + '01'.repeat(j1 + 1) + '0');
  }
}
