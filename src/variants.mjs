// The same transition table started in each of its states, renamed to tree normal form
// (states named in order of first visit from a blank tape, first move to the right).
// The wiki files such machines on one page, so check every variant for earlier work.
//   node variants.mjs <machine> [<machine> ...]
export function parseT(s) {
  return s.split('_').map(t => [t.slice(0, 3), t.slice(3, 6)]);
}
export function variant(machine, start, maxSteps = 1e6) {
  const T = parseT(machine), n = T.length;
  const name = new Map([[start, 0]]);
  const tape = new Map();
  let pos = 0, st = start, mirror = null;
  for (let k = 0; k < maxSteps && name.size < n; k++) {
    const t = T[st][tape.get(pos) ?? 0];
    if (t[0] === '-') break;
    if (mirror === null) mirror = t[1] === 'L';
    tape.set(pos, +t[0]);
    pos += t[1] === 'R' ? 1 : -1;
    st = t.charCodeAt(2) - 65;
    if (st < 0 || st >= n) break;
    if (!name.has(st)) name.set(st, name.size);
  }
  if (name.size < n) return null;                       // some state is never reached
  const out = new Array(n);
  for (const [old, nu] of name) {
    out[nu] = T[old].map(t => {
      if (t[0] === '-') return '---';
      const d = mirror ? (t[1] === 'L' ? 'R' : 'L') : t[1];
      return t[0] + d + String.fromCharCode(65 + name.get(t.charCodeAt(2) - 65));
    }).join('');
  }
  return out.join('_');
}
export function variants(machine) {
  const n = machine.split('_').length, out = [];
  for (let s = 0; s < n; s++) out.push({ start: 'ABCDEF'[s], tnf: variant(machine, s) });
  return out;
}
if (process.argv[1] && process.argv[1].split(/[/\\]/).pop() === 'variants.mjs') {
  for (const m of process.argv.slice(2)) {
    console.log(m);
    for (const v of variants(m)) console.log(`  start ${v.start}: ${v.tnf ?? '(does not reach every state)'}${v.tnf && !v.tnf.startsWith('1RB') ? '   not 1RB form' : ''}`);
  }
}
