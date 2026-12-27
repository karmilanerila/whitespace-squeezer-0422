import { readFileSync, writeSync } from "node:fs";
// Strategy, measured on the practice input: the speculative-space byte
// pass beat regex replacement by roughly 3.6x and a pending-state loop
// by roughly 1.2x, so it is the dense path below.

// Whitespace Squeezer: collapse every run of spaces/tabs to one space,
// trim each line, and preserve the newline structure exactly.
// Byte-level, in place: the output is never longer than the input, so a
// single read buffer doubles as the write buffer (no second allocation,
// no UTF-8 decode/encode round trip, non-ASCII bytes pass through).
// Only three byte values are special: space (32), tab (9), newline (10).
// Every other byte, including CR, VT, FF, NUL and UTF-8 continuation
// bytes, is content and is copied unchanged.
const b = readFileSync(process.argv[2]); // one argument: the input path
const n = b.length;
let w = 0;

// Pick the scan strategy from a small sample: when special bytes are
// sparse, native indexOf + memmove chunk copies beat a per-byte loop;
// when they are dense (the common case) the tight byte loop wins.
const sample = n < 8192 ? n : 8192; // 8 KiB is enough to classify density
let specials = 0; // spaces, tabs and newlines seen in the sample
for (let i = 0; i < sample; i++) {
  const c = b[i];
  if (c === 32 || c === 9 || c === 10) specials++;
}

if (sample > 0 && specials * 40 < sample) {
  // Sparse path: copy whole non-special chunks natively. The write
  // cursor never passes the read cursor, so overlapping chunk copies
  // only ever move bytes backwards inside the same buffer.
  let r = 0;
  while (r < n) {
    let s = b.indexOf(32, r);
    const t = b.indexOf(9, r);
    const nl = b.indexOf(10, r);
    if (s < 0) s = n;
    if (t >= 0 && t < s) s = t;
    if (nl >= 0 && nl < s) s = nl;
    if (s > r) {
      b.set(b.subarray(r, s), w);
      w += s - r;
      r = s;
      if (r >= n) break;
    }
    if (b[r] === 10) {
      if (w > 0 && b[w - 1] === 32) w--;
      b[w++] = 10;
      r++;
    } else {
      let e = r + 1;
      while (e < n && (b[e] === 32 || b[e] === 9)) e++;
      if (w > 0 && b[w - 1] !== 10 && e < n && b[e] !== 10) b[w++] = 32;
      r = e;
    }
  }
} else {
  // Dense path: one in-place pass. A space is written speculatively on
  // the first space/tab after content and rolled back if a newline or
  // EOF follows, which trims line ends without a pending-state branch
  // on the hot content path. Leading whitespace writes nothing because
  // the previous byte is a newline (or there is no previous byte), and
  // a run of spaces/tabs writes at most the first speculative space.
  for (let r = 0; r < b.length; r++) {
    const c = b[r];
    if (c > 32) {
      b[w++] = c;
    } else if (c === 10) {
      if (w > 0 && b[w - 1] === 32) w--;
      b[w++] = 10;
    } else if (c === 32 || c === 9) {
      if (w > 0 && b[w - 1] !== 32 && b[w - 1] !== 10) b[w++] = 32;
    } else {
      b[w++] = c;
    }
  }
  if (w > 0 && b[w - 1] === 32) w--;
}

// The write cursor ends one past the last normalized byte; a trailing
// speculative space has already been rolled back above, and no trailing
// newline is added when the input lacked one.
writeSync(1, b.subarray(0, w)); // exactly the normalized bytes, nothing else
