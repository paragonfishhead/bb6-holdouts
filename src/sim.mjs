// Turing machine simulator for bbchallenge-format machines, e.g.
//   1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA
// Each state is "<write><move><next>" for reading 0, then for reading 1.
// "---" is an undefined transition; reaching it counts as halting.
//
// Usage:
//   node sim.mjs run <machine> <maxSteps>
//   node sim.mjs edges <machine> <maxSteps> [maxLines] [side]
//        print the tape (run-length compressed) each time the head reaches a
//        new leftmost/rightmost cell; side = L | R | both
//   node sim.mjs png <machine> <maxSteps> <out.png> [rows] [width]
//        space-time diagram: one row per sampled step, time runs downward
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

export function parse(s) {
  const states = s.trim().split('_');
  const n = states.length;
  const next = new Int8Array(2 * n), write = new Uint8Array(2 * n), move = new Int8Array(2 * n);
  states.forEach((t, q) => {
    if (t.length !== 6) throw new Error('bad state ' + t);
    for (let b = 0; b < 2; b++) {
      const w = t[3 * b], m = t[3 * b + 1], x = t[3 * b + 2];
      const i = 2 * q + b;
      if (w === '-') { next[i] = -2; continue; }          // undefined transition
      write[i] = +w;
      move[i] = m === 'R' ? 1 : -1;
      const k = x.charCodeAt(0) - 65;
      next[i] = k >= 0 && k < n ? k : -1;                 // any other letter = halt
    }
  });
  return { n, next, write, move, text: s.trim() };
}

export class Sim {
  constructor(tm, size = 1 << 27) {
    this.tm = tm;
    this.tape = new Uint8Array(size);
    this.origin = size >> 1;
    this.pos = this.origin; this.state = 0; this.steps = 0;
    this.lo = this.pos; this.hi = this.pos;               // visited extent
    this.halted = false;
  }
  // Run up to `budget` more steps. Returns the number actually run.
  run(budget) {
    const { next, write, move } = this.tm, tape = this.tape;
    let pos = this.pos, st = this.state, lo = this.lo, hi = this.hi, k = 0;
    const end = tape.length - 2;
    while (k < budget) {
      const i = (st << 1) | tape[pos];
      const ns = next[i];
      if (ns === -2) { this.halted = true; break; }       // undefined: stop before it
      tape[pos] = write[i]; pos += move[i]; k++;
      if (pos < lo) lo = pos; else if (pos > hi) hi = pos;
      if (ns < 0) { this.halted = true; break; }
      st = ns;
      if (pos < 2 || pos > end) throw new Error('tape exhausted');
    }
    this.pos = pos; this.state = st; this.lo = lo; this.hi = hi; this.steps += k;
    return k;
  }
  // Run until the head visits a cell outside the visited extent (or budget ends).
  runToEdge(budget) {
    const { next, write, move } = this.tm, tape = this.tape;
    let pos = this.pos, st = this.state, k = 0, hit = 0;
    const lo = this.lo, hi = this.hi;
    while (k < budget) {
      const i = (st << 1) | tape[pos];
      const ns = next[i];
      if (ns === -2) { this.halted = true; break; }
      tape[pos] = write[i]; pos += move[i]; k++;
      if (ns < 0) { this.halted = true; break; }
      st = ns;
      if (pos < lo) { this.lo = pos; hit = -1; break; }
      if (pos > hi) { this.hi = pos; hit = 1; break; }
    }
    this.pos = pos; this.state = st; this.steps += k;
    return hit;
  }
  ones() { let c = 0; for (let p = this.lo; p <= this.hi; p++) c += this.tape[p]; return c; }
  // Tape as a string with the head shown as <S>, trimmed to the visited extent.
  show() {
    let l = '', r = '';
    for (let p = this.lo; p < this.pos; p++) l += this.tape[p];
    for (let p = this.pos; p <= this.hi; p++) r += this.tape[p];
    return rle(l) + ' <' + String.fromCharCode(65 + this.state) + '> ' + rle(r);
  }
}

// Greedy run-length compression with block periods 1..8: "101010" -> "(10)^3".
export function rle(s, maxP = 8, minRep = 3) {
  let out = [], i = 0, lit = '';
  const flush = () => { if (lit) { out.push(lit); lit = ''; } };
  while (i < s.length) {
    let best = null;
    for (let p = 1; p <= maxP && i + p <= s.length; p++) {
      let r = 1;
      while (s.startsWith(s.slice(i, i + p), i + r * p)) r++;
      if (r >= minRep && (!best || r * p > best.r * best.p)) best = { p, r };
    }
    if (best) {
      flush();
      const blk = s.slice(i, i + best.p);
      out.push((best.p === 1 ? blk : '(' + blk + ')') + '^' + best.r);
      i += best.p * best.r;
    } else { lit += s[i++]; }
  }
  flush();
  return out.join(' ');
}

function crcTable() {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
}
const CRC = crcTable();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
export function writePng(path, w, h, rgb) {
  const raw = Buffer.alloc(h * (1 + 3 * w));
  for (let y = 0; y < h; y++) { raw[y * (1 + 3 * w)] = 0; rgb.copy(raw, y * (1 + 3 * w) + 1, y * 3 * w, (y + 1) * 3 * w); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(path, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0)),
  ]));
}

function main() {
  const [mode, mstr, maxS, ...rest] = process.argv.slice(2);
  if (!mode) { console.log('modes: run | edges | png'); return; }
  const tm = parse(mstr), max = Number(maxS);
  if (mode === 'run') {
    const s = new Sim(tm); const t0 = Date.now();
    while (!s.halted && s.steps < max) s.run(Math.min(1e8, max - s.steps));
    console.log(JSON.stringify({ machine: tm.text, halted: s.halted, steps: s.steps, extent: s.hi - s.lo + 1,
      left: s.origin - s.lo, right: s.hi - s.origin, ones: s.ones(), state: String.fromCharCode(65 + s.state),
      seconds: (Date.now() - t0) / 1000 }));
  } else if (mode === 'edges') {
    const maxLines = Number(rest[0] ?? 60), side = rest[1] ?? 'both';
    const s = new Sim(tm); let lines = 0;
    while (!s.halted && s.steps < max && lines < maxLines) {
      const hit = s.runToEdge(max - s.steps);
      if (hit === 0) break;
      if (side === 'both' || (side === 'L' && hit < 0) || (side === 'R' && hit > 0)) {
        console.log(String(s.steps).padStart(12) + (hit < 0 ? ' L ' : ' R ') + s.show()); lines++;
      }
    }
    console.log(`# stopped at step ${s.steps}, halted=${s.halted}, extent=${s.hi - s.lo + 1}`);
  } else if (mode === 'png') {
    const out = rest[0], rows = Number(rest[1] ?? 1000), width = Number(rest[2] ?? 1200);
    // pass 1: find the extent; pass 2: draw
    const a = new Sim(tm); while (!a.halted && a.steps < max) a.run(Math.min(1e8, max - a.steps));
    const lo = a.lo, span = a.hi - a.lo + 1, total = a.steps;
    const w = Math.min(width, span), stride = Math.max(1, Math.floor(total / rows)), h = Math.floor(total / stride);
    const rgb = Buffer.alloc(w * h * 3, 255);
    const s = new Sim(tm);
    for (let y = 0; y < h; y++) {
      s.run(stride);
      for (let x = 0; x < w; x++) {
        const p0 = lo + Math.floor(x * span / w), p1 = Math.max(p0 + 1, lo + Math.floor((x + 1) * span / w));
        let c = 0; for (let p = p0; p < p1; p++) c += s.tape[p];
        const v = 255 - Math.round(235 * c / (p1 - p0));
        const o = (y * w + x) * 3; rgb[o] = v; rgb[o + 1] = v; rgb[o + 2] = v;
      }
      const hx = Math.min(w - 1, Math.floor((s.pos - lo) * w / span)), o = (y * w + hx) * 3;
      rgb[o] = 220; rgb[o + 1] = 30; rgb[o + 2] = 30;
      if (s.halted) break;
    }
    writePng(out, w, h, rgb);
    console.log(`wrote ${out}: ${w}x${h}, 1 row = ${stride} steps, tape span ${span} cells, halted=${a.halted}`);
  }
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) main();
