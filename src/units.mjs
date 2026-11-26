// Show reachable debris as sequences of units 1^a 0, as a trie: prefix -> next units seen.
import { readFileSync } from 'node:fs';
const lines = readFileSync(process.argv[2], 'utf8').split('\n');
const depth = Number(process.argv[3] ?? 2), maxRows = Number(process.argv[4] ?? 80);
const kids = new Map();
for (const l of lines) {
  const d = l.split(' ')[0];
  const u = d === '' ? [] : d.slice(0, -1).split('0').map(x => x.length);
  for (let i = 0; i < u.length && i <= depth; i++) {
    const key = u.slice(0, i).join(',');
    if (!kids.has(key)) kids.set(key, new Set());
    kids.get(key).add(u[i]);
  }
}
const rows = [...kids].filter(([k]) => (k === '' ? 0 : k.split(',').length) <= depth)
  .sort((a, b) => a[0].split(',').length - b[0].split(',').length || a[0].localeCompare(b[0], 'en', { numeric: true }));
for (const [k, s] of rows.slice(0, maxRows)) console.log(`(${k})`.padEnd(16), [...s].sort((a, b) => a - b).join(' '));
