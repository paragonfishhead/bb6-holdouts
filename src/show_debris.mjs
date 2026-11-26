import { readFileSync } from 'node:fs';
import { rle } from './sim.mjs';
const lines = readFileSync(process.argv[2], 'utf8').split('\n').map(l => l.split(' '));
const maxLen = Number(process.argv[3] ?? 20);
for (const [d, w] of lines) if (d.length <= maxLen) console.log(String(d.length).padStart(3), rle(d, 2, 2).padEnd(46), w ?? '');
