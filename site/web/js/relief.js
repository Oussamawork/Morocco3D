// The heights of the ground come as PNG files: height = red * 256 + green + blue / 256 - 32768. They are unpacked here by hand and never pass through a canvas.
// Brave, Firefox in private windows and Safari change a few pixels whenever a page reads a canvas back, as protection against tracking; one changed step of red is a spike of 256 m. test/noise.cjs imitates that.
const SIZE = 256;
// Only what build/dem.py writes: 256 x 256, 8 bits, RGB, not interlaced. Gives four bytes per point.
export async function unpack(buffer) {
  const b = new Uint8Array(buffer), v = new DataView(buffer), parts = []; let kind = '';
  for (let p = 8; p + 8 <= b.length;) { const n = v.getUint32(p), t = String.fromCharCode(...b.subarray(p + 4, p + 8)); if (t === 'IHDR') kind = [v.getUint32(p + 8), v.getUint32(p + 12), ...b.subarray(p + 16, p + 21)].join(); if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n)); p += n + 12; }
  if (kind !== `${SIZE},${SIZE},8,2,0,0,0`) throw new Error('relief: another kind of picture ' + kind);
  const s = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), W = SIZE * 3, o = new Uint8ClampedArray(SIZE * SIZE * 4);
  let up = new Uint8Array(W);
  for (let y = 0, q = 0, k = 0; y < SIZE; y++) {
    const f = s[q++], row = s.subarray(q, q += W);
    for (let i = 0; i < W; i++) {
      const a = i < 3 ? 0 : row[i - 3], u = up[i], c = i < 3 ? 0 : up[i - 3]; let g = 0;
      if (f === 1) g = a; else if (f === 2) g = u; else if (f === 3) g = a + u >> 1; else if (f === 4) { const e = Math.abs(u - c), h = Math.abs(a - c), l = Math.abs(a + u - 2 * c); g = e <= h && e <= l ? a : h <= l ? u : c; }
      row[i] += g;
    }
    for (let i = 0; i < W; i += 3) { o[k++] = row[i]; o[k++] = row[i + 1]; o[k++] = row[i + 2]; o[k++] = 255; }
    up = row;
  }
  return o;
}
export function sea() { const o = new Uint8ClampedArray(SIZE * SIZE * 4); for (let i = 0; i < o.length; i += 4) { o[i] = 128; o[i + 3] = 255; } return o; }      // height 0 everywhere
// MapLibre takes only pictures from a protocol and reads them back through a canvas. So it gets an empty picture that carries the heights, and its source takes them from there (readImageNow, MapLibre 5.24: look again when it is updated).
let map;
export const relieve = m => { map = m; };            // called right after the map is made, before it asks for the first tile
export function carry(d) {
  const source = map.getSource('dem'); if (!source.readImageNow) throw new Error('relief: MapLibre has changed');
  source.readImageNow = async ({ heights }) => { const n = SIZE + 2, data = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < SIZE; y++) data.set(heights.subarray(y * SIZE * 4, (y + 1) * SIZE * 4), ((y + 1) * n + 1) * 4); return { width: n, height: n, data }; };      // one point of margin, filled by MapLibre from the neighbours
  const i = new Image(); i.heights = d; return i;
}
