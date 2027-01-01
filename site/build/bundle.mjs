// Packs the files of a release that differ from the last one into live/release.txt: node build/bundle.mjs   (live/manifest.txt lists what is live now; update it after publishing with --done)
// The publishing step reads that file from the public repository at a fixed commit and checks every fingerprint.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
const hash = (b, f) => crypto.createHash('sha256').update(b).update(path.basename(f)).digest('hex').slice(0, 8);
const old = new Map(fs.readFileSync('live/manifest.txt', 'utf8').trim().split('\n').map(l => l.split('|')).map(([p, s, h]) => [p, h]));
const files = {}, now = [], all = fs.readdirSync('dist/web', { recursive: true }).filter(f => (/\.(js|css|html|txt)$/.test(f) || /^streets\/.*\.json$/.test(f) || f === 'guide/bus.json' || f === 'packs/heads.json' || f === 'preview.jpg' || f.startsWith('data/trees/')) && !f.startsWith('vendor'));
for (const f of all) { const b = fs.readFileSync('dist/web/' + f), h = hash(b, f); now.push(`${f}|${b.length}|${h}`); if (old.get(f) !== h) files[f] = [h, b.length, b.toString(/\.(jpg|bin)$/.test(f) ? 'base64' : 'utf8')]; }   // the publishing step decodes .jpg and .bin files
if (process.argv[2] === '--done') { fs.writeFileSync('live/manifest.txt', now.sort().join('\n') + '\n'); process.exit(); }
const server = Object.fromEntries(['worker.js', 'api.js', 'stats.js', 'headers.txt', 'old-address.js'].map(f => [f, fs.readFileSync('server/' + f, 'utf8')]));
const out = zlib.gzipSync(JSON.stringify({ files, server }), { level: 9 }).toString('base64'); fs.mkdirSync('live', { recursive: true }); fs.writeFileSync('live/release.txt', out);
console.log(Object.entries(files).map(([f, [h, n]]) => `${f}|${n}|${h}`).join('\n')); console.log(out.length, crypto.createHash('sha256').update(out).digest('hex'));
