// Build without the map data, which is not in the repository: node publish/borrow.mjs dist/web
// build/preload.mjs reads a few of those files. They are fetched from the live site, as every visitor's browser does, and checked against build/mapdata.txt.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const root = process.argv[2], SITE = process.env.RABAT_SITE || 'https://rabat3d.com', here = f => new URL('../build/' + f, import.meta.url);
const preload = fs.readFileSync(here('preload.mjs'), 'utf8'), list = fs.readFileSync(here('mapdata.txt'), 'utf8').split('\n').filter(Boolean).map(l => l.split('|'));
for (const [p, , want] of list.filter(([p]) => p.startsWith('/vendor/') || preload.includes(`'${p.slice(1)}'`))) {
  const f = path.join(root, p); if (fs.existsSync(f)) continue;
  for (let i = 1; ; i++) try {
    const r = await fetch(SITE + p, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error('answer ' + r.status);
    const b = Buffer.from(await r.arrayBuffer()), h = crypto.createHash('sha256').update(b).update(path.basename(p)).digest('hex').slice(0, 8); if (h !== want) throw new Error('fingerprint ' + h + ', expected ' + want);
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); console.log('borrowed', p, b.length); break;
  } catch (e) { if (i === 4) throw new Error(`${p}: ${e.message}`); await new Promise(r => setTimeout(r, 3000 * i)); }
}
