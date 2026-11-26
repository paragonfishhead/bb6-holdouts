// Finite-automata-reduction (FAR) search for a non-halting certificate, the "direct"
// method: choose a DFA that reads the tape left of the head; the least NFA closed under
// the machine's steps then recognises (a superset of) all configurations that halt.
// If it rejects the blank start configuration, the machine never halts.
//
//   node far.mjs <machine> <maxStates> [maxSeconds] [side L|R|both] [startState]
//
// States of the NFA: (q, f) for a DFA state q and a machine state f, plus HALT.
// It reads the head cell and then the tape to the right. T[b] is its transition relation.
// Rules, for a machine transition (f, r) -> write w, move, next t:
//   undefined:  (q,f) --r--> HALT
//   move right: (q,f) --r--> (delta(q,w), t)
//   move left:  for every q', b with delta(q', b) = q:
//               (q,f) --r--> every state reachable from (q', t) by reading b then w
// A state is accepting if it reaches HALT reading zeros only. delta(0, 0) = 0, so
// leading zeros of the left tape are ignored.

export function parseTM(s, mirror = false) {
  const parts = s.split('_');
  return parts.map(st => [st.slice(0, 3), st.slice(3, 6)].map(t => {
    const next = t.charCodeAt(2) - 65;
    if (t[0] === '-' || next < 0 || next >= parts.length) return null;   // undefined or a halt state
    const right = (t[1] === 'R') !== mirror;
    return { w: +t[0], right, t: next };
  }));
}

// Closure for a (possibly partial) DFA `delta` (Int8Array 2n, -1 = undefined).
// Returns the accepting set as [lo, hi] bit words over NFA states.
function closure(tm, n, delta, T) {
  const F = tm.length, S = n * F + 1, HALT = n * F;
  T.fill(0);
  const set = (b, x, y) => { const i = (b * S + x) * 2 + (y >>> 5); const m = 1 << (y & 31); if (T[i] & m) return false; T[i] |= m; return true; };
  set(0, HALT, HALT); set(1, HALT, HALT);
  // predecessors under delta: pre[q] = list of (q', b)
  const pre = Array.from({ length: n }, () => []);
  for (let q = 0; q < n; q++) for (let b = 0; b < 2; b++) { const d = delta[2 * q + b]; if (d >= 0) pre[d].push(q, b); }
  let changed = true;
  while (changed) {
    changed = false;
    for (let q = 0; q < n; q++) for (let f = 0; f < F; f++) for (let r = 0; r < 2; r++) {
      const tr = tm[f][r], x = q * F + f;
      if (!tr) { if (set(r, x, HALT)) changed = true; continue; }
      if (tr.right) {
        const d = delta[2 * q + tr.w];
        if (d >= 0 && set(r, x, d * F + tr.t)) changed = true;
        continue;
      }
      const dst = (r * S + x) * 2, p = pre[q];
      for (let k = 0; k < p.length; k += 2) {
        const src = (p[k + 1] * S + p[k] * F + tr.t) * 2;          // T[b][(q', t)]
        for (let word = 0; word < 2; word++) {
          let bits = T[src + word];
          while (bits) {
            const low = bits & -bits; bits ^= low;
            const y = (word << 5) + (31 - Math.clz32(low));
            const via = (tr.w * S + y) * 2;                          // T[w][y]
            const a0 = T[dst] | T[via], a1 = T[dst + 1] | T[via + 1];
            if (a0 !== T[dst] || a1 !== T[dst + 1]) { T[dst] = a0; T[dst + 1] = a1; changed = true; }
          }
        }
      }
    }
  }
  // accepting: reaches HALT on zeros
  let lo = 0, hi = 0;
  if (HALT < 32) lo = 1 << HALT; else hi = 1 << (HALT - 32);
  for (let again = true; again;) {
    again = false;
    for (let x = 0; x < S; x++) {
      const inA = x < 32 ? (lo >>> x) & 1 : (hi >>> (x - 32)) & 1;
      if (inA) continue;
      if ((T[x * 2] & lo) || (T[x * 2 + 1] & hi)) { if (x < 32) lo |= 1 << x; else hi |= 1 << (x - 32); again = true; }
    }
  }
  return [lo, hi];
}

export function accepts(tm, n, delta, start = 0) {
  const S = n * tm.length + 1;
  const [lo, hi] = closure(tm, n, delta, new Int32Array(2 * S * 2));
  return start < 32 ? ((lo >>> start) & 1) === 1 : ((hi >>> (start - 32)) & 1) === 1;
}

// Depth-first search over DFAs with exactly-at-most n states, states numbered in order of
// first use. Returns { delta } for the first DFA that rejects the start, or null.
export function search(tm, n, start = 0, deadline = Infinity, stats = { nodes: 0 }) {
  const F = tm.length, S = n * F + 1;
  if (S > 64) throw new Error('too many NFA states for this implementation');
  const delta = new Int8Array(2 * n).fill(-1), T = new Int32Array(2 * S * 2);
  delta[0] = 0;
  let timedOut = false;
  const rec = (k, used) => {            // k = next table entry, used = number of DFA states in use
    if (timedOut) return false;
    if (k === 2 * n) return true;
    if ((k >> 1) >= used) return true;  // entries of unused states stay undefined: finished early
    const lim = Math.min(used, n - 1);
    for (let d = 0; d <= lim; d++) {
      delta[k] = d;
      stats.nodes++;
      if ((stats.nodes & 1023) === 0 && Date.now() > deadline) { timedOut = true; return false; }
      const [lo, hi] = closure(tm, n, delta, T);
      const acc = start < 32 ? (lo >>> start) & 1 : (hi >>> (start - 32)) & 1;
      if (!acc && rec(k + 1, Math.max(used, d + 1))) return true;
    }
    delta[k] = -1;
    return false;
  };
  const ok = rec(1, 1);
  if (timedOut) return { timedOut: true };
  if (!ok) return null;
  // complete unused entries so the DFA is total (send them to state 0)
  const full = Int8Array.from(delta, d => (d < 0 ? 0 : d));
  if (accepts(tm, n, full, start)) return { partialOnly: true, delta: Array.from(delta) };
  return { delta: Array.from(full) };
}

if (process.argv[1] && process.argv[1].split(/[/\\]/).pop() === 'far.mjs') {
  const [machine, maxN = '5', maxS = '60', side = 'both', startArg = 'A'] = process.argv.slice(2);
  const t0 = Date.now(), deadline = t0 + Number(maxS) * 1000;
  const startState = startArg.charCodeAt(0) - 65;
  let found = false;
  outer:
  for (let n = 1; n <= Number(maxN); n++) for (const sd of side === 'both' ? ['L', 'R'] : [side]) {
    const tm = parseTM(machine, sd === 'R');
    const stats = { nodes: 0 };
    const r = search(tm, n, startState, deadline, stats);
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    if (r && r.timedOut) { console.log(`n=${n} ${sd}: time limit (${stats.nodes} nodes, ${secs}s)`); break outer; }
    if (r && r.delta && !r.partialOnly) {
      console.log(`n=${n} ${sd}: CERTIFICATE, DFA on the ${sd === 'L' ? 'left' : 'right'} side, delta = [${r.delta.join(',')}] (${stats.nodes} nodes, ${secs}s)`);
      found = true; break outer;
    }
    console.log(`n=${n} ${sd}: none (${stats.nodes} nodes, ${secs}s)`);
  }
  console.log(found ? '# non-halting certificate found' : '# no certificate within the limits');
}
