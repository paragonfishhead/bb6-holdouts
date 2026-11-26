// FAR check for a given DFA of any size (see far.mjs for the method), plus the family of
// "last k cells" DFAs: the DFA state is the k cells nearest the head on one side.
//
//   node far_check.mjs ngram <machine> <maxK> [maxSeconds]
//        try k = 1..maxK on both sides, for every start state of the machine
import { parseTM } from './far.mjs';

// delta: Int32Array(2n), total. Returns a Uint8Array over NFA states: 1 = accepting
// (may halt). NFA state (q, f) has index q*F + f; HALT = n*F.
export function acceptingSet(tm, n, delta, deadline = Infinity) {
  const F = tm.length, S = n * F + 1, HALT = n * F, W = (S + 31) >>> 5;
  const T = [new Uint32Array(S * W), new Uint32Array(S * W)];
  const set = (b, x, y) => { T[b][x * W + (y >>> 5)] |= 1 << (y & 31); };
  set(0, HALT, HALT); set(1, HALT, HALT);
  const pre = Array.from({ length: n }, () => []);
  for (let q = 0; q < n; q++) for (let b = 0; b < 2; b++) pre[delta[2 * q + b]].push(q, b);
  const left = [];                                  // rules for left moves: [x, r, w, t, q]
  for (let q = 0; q < n; q++) for (let f = 0; f < F; f++) for (let r = 0; r < 2; r++) {
    const tr = tm[f][r], x = q * F + f;
    if (!tr) set(r, x, HALT);
    else if (tr.right) set(r, x, delta[2 * q + tr.w] * F + tr.t);
    else left.push(x, r, tr.w, tr.t, q);
  }
  for (let changed = true; changed;) {
    changed = false;
    if (Date.now() > deadline) return null;
    for (let i = 0; i < left.length; i += 5) {
      const x = left[i], r = left[i + 1], w = left[i + 2], t = left[i + 3], p = pre[left[i + 4]];
      const dst = x * W, Tr = T[r], Tw = T[w];
      for (let k = 0; k < p.length; k += 2) {
        const Tb = T[p[k + 1]], src = (p[k] * F + t) * W;
        for (let word = 0; word < W; word++) {
          let bits = Tb[src + word];
          while (bits) {
            const low = bits & -bits; bits ^= low;
            const via = ((word << 5) + (31 - Math.clz32(low))) * W;
            for (let j = 0; j < W; j++) {
              const v = (Tr[dst + j] | Tw[via + j]) >>> 0;
              if (v !== Tr[dst + j]) { Tr[dst + j] = v; changed = true; }
            }
          }
        }
      }
    }
  }
  const acc = new Uint8Array(S); acc[HALT] = 1;
  for (let again = true; again;) {
    again = false;
    for (let x = 0; x < S; x++) {
      if (acc[x]) continue;
      const row = x * W;
      for (let word = 0; word < W && !acc[x]; word++) {
        let bits = T[0][row + word];
        while (bits) {
          const low = bits & -bits; bits ^= low;
          if (acc[(word << 5) + (31 - Math.clz32(low))]) { acc[x] = 1; again = true; break; }
        }
      }
    }
  }
  return acc;
}

export function ngramDelta(k) {
  const n = 1 << k, mask = n - 1, d = new Int32Array(2 * n);
  for (let q = 0; q < n; q++) for (let b = 0; b < 2; b++) d[2 * q + b] = ((q << 1) | b) & mask;
  return d;
}

if (process.argv[1] && process.argv[1].split(/[/\\]/).pop() === 'far_check.mjs') {
  const [mode, machine, maxK = '8', maxS = '120'] = process.argv.slice(2);
  if (mode === 'ngram') {
    const t0 = Date.now(), deadline = t0 + Number(maxS) * 1000;
    const F = machine.split('_').length;
    const proved = new Set();
    for (let k = 1; k <= Number(maxK); k++) for (const sd of ['L', 'R']) {
      const acc = acceptingSet(parseTM(machine, sd === 'R'), 1 << k, ngramDelta(k), deadline);
      if (!acc) { console.log(`k=${k} ${sd}: time limit`); k = 99; break; }
      const safe = [];
      for (let f = 0; f < F; f++) if (!acc[f]) { safe.push('ABCDEF'[f]); proved.add(f); }   // DFA state 0 = all zeros
      console.log(`k=${k} ${sd}: start states proved non-halting: ${safe.join('') || '-'}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
    console.log(`# proved for start states: ${[...proved].sort().map(f => 'ABCDEF'[f]).join('') || 'none'}`);
  }
}
