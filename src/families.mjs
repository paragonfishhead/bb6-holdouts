// Group machines that are the same transition table up to renaming states, mirroring
// left/right and choosing a different start state. Such machines share their rules (and
// usually their analysis) but run different trajectories from a blank tape.
//   node families.mjs <file with one machine per line (last word of each line)> [outFile]
import { readFileSync, writeFileSync } from 'node:fs';

function perms(n) {
  const out = [], a = [...Array(n).keys()];
  const rec = k => {
    if (k === n) { out.push(a.slice()); return; }
    for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; rec(k + 1); [a[k], a[i]] = [a[i], a[k]]; }
  };
  rec(0);
  return out;
}
const PERMS = new Map();
export function familyKey(machine) {
  const T = machine.split('_').map(t => [t.slice(0, 3), t.slice(3, 6)]), n = T.length;
  if (!PERMS.has(n)) PERMS.set(n, perms(n));
  let best = null;
  for (const p of PERMS.get(n)) for (const mirror of [false, true]) {   // p[old] = new index
    const out = new Array(n);
    for (let old = 0; old < n; old++) {
      out[p[old]] = T[old].map(t => {
        if (t[0] === '-') return '---';
        const d = mirror ? (t[1] === 'L' ? 'R' : 'L') : t[1];
        const q = t.charCodeAt(2) - 65;
        return t[0] + d + (q >= 0 && q < n ? String.fromCharCode(65 + p[q]) : t[2]);
      }).join('');
    }
    const s = out.join('_');
    if (best === null || s < best) best = s;
  }
  return best;
}
if (process.argv[1] && process.argv[1].split(/[/\\]/).pop() === 'families.mjs') {
  const [file, outFile] = process.argv.slice(2);
  const ms = readFileSync(file, 'utf8').split('\n').map(l => l.trim().split(/[\s,]+/).pop()).filter(m => /^[01][LR][A-Z]/.test(m));
  const fam = new Map();
  for (const m of ms) { const k = familyKey(m); if (!fam.has(k)) fam.set(k, []); fam.get(k).push(m); }
  const lines = [...fam.entries()].map(([k, v]) => k + '\t' + v.join(' '));
  if (outFile) writeFileSync(outFile, lines.join('\n') + '\n');
  const sizes = {};
  for (const v of fam.values()) sizes[v.length] = (sizes[v.length] ?? 0) + 1;
  console.log(`${ms.length} machines in ${fam.size} families; families by size:`, JSON.stringify(sizes));
}
