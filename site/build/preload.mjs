// Tells the browser at once about every file the first view needs: node build/preload.mjs DIST_WEB   (called by build/dist.sh)
// Without this list it finds them one after the other: a module names the next modules, they ask for data, and the data names the map pieces. Each step costs a trip to the server and back.
import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2], page = path.join(root, 'index.html'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), html = fs.readFileSync(page, 'utf8'), three = 'vendor/three.module.min.js';
// static imports only: what a module fetches later, with import(), stays for later
const imports = f => [...read(f).matchAll(/(?:^|[;}\n])\s*(?:import|export)\b\s*(?:[\w$*{][^;"'()]*?\bfrom\s*)?["']([^"']+)["']/g)].map(m => m[1] === 'three' ? three : path.posix.join(path.posix.dirname(f), m[1]));
const found = new Set(), walk = f => { if (found.has(f)) return; found.add(f); imports(f).forEach(walk); };
['js/closeups.js', 'js/main.js'].forEach(walk);
const edition = /EDITION\s*=\s*(\d+)/.exec(fs.readFileSync(new URL('../web/js/packs.js', import.meta.url), 'utf8'))[1];
const data = ['guide/ground-heights.bin', 'packs/index.json', 'packs/heads.json', 'data/rail.json', 'data/water.bin', 'data/decks.json', 'data/roads.json', 'data/walls.json', 'data/minarets.json'];   // short on purpose: everything on it competes with the program for the line
for (const f of [...found, ...data]) if (!fs.existsSync(path.join(root, f))) throw new Error('preload: no file ' + f);
const links = [...[...found].map(f => `<link rel="modulepreload" href="${f}">`), ...data.map(f => `<link rel="preload" as="fetch" crossorigin href="${f}?v=${edition}">`)].join('\n'), mark = '<!-- preload -->';
if (html.split(mark).length !== 2) throw new Error('preload: no place for the list in index.html');
fs.writeFileSync(page, html.replace(mark, links)); console.log(`preload: ${found.size} modules, ${data.length} data files`);
