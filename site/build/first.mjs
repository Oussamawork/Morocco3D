// Puts the map pieces of the usual first picture, listed in web/js/first.js, into two files: node build/first.mjs DIST_WEB   (called by build/dist.sh)
// packs/first-phone.bin and packs/first-desk.bin. One file instead of about 27 pieces: no bytes in between that nobody asked for, and no request that counts towards the daily limit (server/worker.js).
// In a file: the length of the list, the list (piece, bytes), then the pieces in the order in which they are needed.
import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2], packs = path.join(root, 'packs'), json = f => JSON.parse(fs.readFileSync(path.join(packs, f), 'utf8')), index = json('index.json'), heads = json('heads.json');
const text = fs.readFileSync(new URL('../web/js/first.js', import.meta.url), 'utf8'), list = k => new RegExp(k + ": '([^']+)'").exec(text)[1].split(' ');
const [lng, lat] = /HOME = \{ center: \[([-\d.]+), ([-\d.]+)\]/.exec(fs.readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8')).slice(1).map(Number), n14 = 2 ** 14, mid = [(lng + 180) / 360 * n14, (.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI / 2) * n14];
const from = t => { const [, , x, y] = t.split('/').map(Number); return Math.hypot(x + .5 - mid[0], y + .5 - mid[1]); }, NEAR = 9;
// heights and the nearest houses first, because they take the longest to put together; the houses far away last, because the first picture does not wait for them
const order = l => { const of = s => l.filter(t => t.startsWith(s + '/')), b3 = of('b3').sort((a, b) => from(a) - from(b)); return [...of('dem'), ...b3.slice(0, NEAR), ...of('osm'), ...of('sat'), ...b3.slice(NEAR)]; };
for (const p of ['phone', 'desk']) {
  const names = {}, bytes = [];
  for (const t of order(list(p))) {
    const i = t.indexOf('/'), src = t.slice(0, i), id = t.slice(i + 1), n = index[src].t[id]; if (n === undefined) throw new Error('first: no piece ' + t);
    const file = `${src}-${index[src].k[n]}.bin`, [base, at] = heads[file], [o, len] = at[id], f = fs.openSync(path.join(packs, file)), b = Buffer.alloc(len); fs.readSync(f, b, 0, len, base + o); fs.closeSync(f); names[t] = len; bytes.push(b);
  }
  const head = Buffer.from(JSON.stringify(names)), n = Buffer.alloc(4); n.writeUInt32LE(head.length); const all = Buffer.concat([n, head, ...bytes]);
  fs.writeFileSync(path.join(packs, `first-${p}.bin`), all); console.log(`first-${p}: ${bytes.length} pieces, ${Math.round(all.length / 1024)} KB`);
}
