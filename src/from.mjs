// Start a machine from an arbitrary configuration and report what happens at the
// next "event" (a firing of one of the chosen transitions), or whether it halts.
//
//   import { expand, runFrom } from './from.mjs'
//   runFrom(tm, '1^6 0 1^109', 'F', '', ['F0'], maxSteps)
//
// A tape spec is words separated by spaces: literal bits, "1^6", or "(01)^5".
// The head sits on the first cell of the right spec (a blank 0 if it is empty).
import { parse, rle } from './sim.mjs';

export function expand(spec) {
  let out = '';
  for (const w of spec.trim().split(/\s+/).filter(Boolean)) {
    const m = w.match(/^\(?([01]+)\)?\^(\d+)$/);
    out += m ? m[1].repeat(Number(m[2])) : w;
  }
  if (!/^[01]*$/.test(out)) throw new Error('bad tape spec: ' + spec);
  return out;
}

// Returns { kind: 'event'|'halt'|'limit', steps, left, state, right, trans }.
// left/right are the raw bit strings around the head, trimmed of outer zeros.
export function runFrom(tm, leftSpec, state, rightSpec, events, maxSteps = 1e9, skipFirst = true, size = 1 << 22) {
  const { next, write, move } = tm;
  const tape = new Uint8Array(size);
  const L = expand(leftSpec), R = expand(rightSpec);
  let pos = size >> 1;
  for (let i = 0; i < L.length; i++) tape[pos - L.length + i] = +L[i];
  for (let i = 0; i < R.length; i++) tape[pos + i] = +R[i];
  let lo = pos - L.length, hi = pos + Math.max(R.length, 1) - 1;
  const want = new Set(events.map(t => 2 * (t.charCodeAt(0) - 65) + Number(t[1])));
  let st = state.charCodeAt(0) - 65, k = 0;
  const snap = (kind, i) => {
    let a = lo, b = hi;
    while (a < pos && tape[a] === 0) a++;
    while (b > pos && tape[b] === 0) b--;
    let l = '', r = '';
    for (let p = a; p < pos; p++) l += tape[p];
    for (let p = pos; p <= b; p++) r += tape[p];
    return { kind, steps: k, left: l, state: String.fromCharCode(65 + st), right: r,
      trans: i === undefined ? '' : String.fromCharCode(65 + (i >> 1)) + (i & 1) };
  };
  while (k < maxSteps) {
    const i = (st << 1) | tape[pos];
    const ns = next[i];
    if (ns === -2) return snap('halt', i);
    if (want.has(i) && !(skipFirst && k === 0)) return snap('event', i);
    tape[pos] = write[i]; pos += move[i]; k++;
    if (pos < lo) lo = pos; else if (pos > hi) hi = pos;
    if (pos < 2 || pos > size - 3) throw new Error('tape exhausted');
    if (ns < 0) return snap('halt', i);
    st = ns;
  }
  return snap('limit');
}

export const fmt = r => `${r.kind.padEnd(5)} ${String(r.steps).padStart(10)}  ${rle(r.left)} <${r.state}> ${rle(r.right)}`;

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('from.mjs')) {
  const [mstr, left, state, right, ev = '', maxS = '1e9', n = '1'] = process.argv.slice(2);
  const tm = parse(mstr);
  let l = left, s = state, r = right;
  for (let i = 0; i < Number(n); i++) {
    const res = runFrom(tm, l, s, r, ev.split(',').filter(Boolean), Number(maxS));
    console.log(fmt(res));
    if (res.kind !== 'event') break;
    l = res.left; s = res.state; r = res.right;
  }
}
