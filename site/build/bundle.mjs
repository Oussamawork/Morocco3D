// Packs the files of a release that differ from the last one into live/release.txt: node build/bundle.mjs   (live/manifest.txt lists what is live now; update it after publishing with --done)
// The publishing step reads that file from the public repository at a fixed commit and checks every fingerprint.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, ['build/inline.mjs', 'dist/web'], { stdio: 'inherit' });                          // stops when the page holds a script that server/headers.txt does not allow
const hash = (b, f) => crypto.createHash('sha256').update(b).update(path.basename(f)).digest('hex').slice(0, 8);
const old = new Map(fs.readFileSync('live/manifest.txt', 'utf8').trim().split('\n').map(l => l.split('|')).map(([p, s, h]) => [p, h]));
const files = {}, now = [], all = fs.readdirSync('dist/web', { recursive: true }).filter(f => (/\.(js|css|html|txt|xml)$/.test(f) || /^streets\/.*\.json$/.test(f) || f === 'guide/bus.json' || f === 'guide/walk.bin' || /^guide\/ground-.*\.bin$/.test(f) || f === 'packs/heads.json' || f === 'packs/first.json' || f === 'preview.jpg' || /^places\/.*\.jpg$/.test(f) || f.startsWith('data/trees/')) && !f.startsWith('vendor'));
for (const f of all) { const b = fs.readFileSync('dist/web/' + f), h = hash(b, f); now.push(`${f}|${b.length}|${h}`); if (old.get(f) !== h) files[f] = [h, b.length, b.toString(/\.(jpg|bin)$/.test(f) ? 'base64' : 'utf8')]; }   // the publishing step decodes .jpg and .bin files
if (process.argv[2] === '--done') { fs.writeFileSync('live/manifest.txt', now.sort().join('\n') + '\n'); process.exit(); }
const server = Object.fromEntries(['worker.js', 'api.js', 'stats.js', 'headers.txt', 'old-address.js'].map(f => [f, fs.readFileSync('server/' + f, 'utf8')]));
// in parts of about 2.5 MB, so that the publishing step can read each one
const parts = [{}]; let sum = 0; for (const [f, v] of Object.entries(files)) { const n = zlib.gzipSync(v[2]).length * 4 / 3; if (sum + n > 2.5e6 && sum) { parts.push({}); sum = 0; } parts.at(-1)[f] = v; sum += n; }
for (const f of fs.readdirSync('live')) if (f.startsWith('release')) fs.unlinkSync('live/' + f);
console.log(Object.entries(files).filter(([f]) => !f.startsWith('streets/')).map(([f, [h, n]]) => `${f}|${n}|${h}`).join('\n'));
console.log('files', Object.keys(files).length); console.log(JSON.stringify(parts.map((p, i) => { const out = zlib.gzipSync(JSON.stringify(i ? { files: p } : { files: p, server }), { level: 9 }).toString('base64'); fs.writeFileSync(`live/release-${i + 1}.txt`, out); return crypto.createHash('sha256').update(out).digest('hex'); })));
