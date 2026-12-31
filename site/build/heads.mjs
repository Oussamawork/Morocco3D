// Writes web/packs/heads.json: where each tile lies in its bundle, so that the page needs no request per bundle to find out. Run after rebuilding the bundles: node build/heads.mjs
import fs from 'node:fs';
const out = {}; for (const f of fs.readdirSync('web/packs').filter(f => f.endsWith('.bin')).sort()) { const b = fs.readFileSync('web/packs/' + f), n = b.readUInt32LE(0); out[f] = [4 + n, JSON.parse(b.toString('utf8', 4, 4 + n))]; }
fs.writeFileSync('web/packs/heads.json', JSON.stringify(out)); console.log(Object.keys(out).length, 'bundles');
