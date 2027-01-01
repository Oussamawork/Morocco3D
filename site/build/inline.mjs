// The browser only runs the scripts inside web/index.html whose fingerprints stand in server/headers.txt (Content-Security-Policy). This checks them: node build/inline.mjs DIST_WEB   (called by build/dist.sh and build/bundle.mjs)
// After a change to a script inside web/index.html, in the folder site:   node build/inline.mjs --write
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const rules = new URL('../server/headers.txt', import.meta.url), write = process.argv[2] === '--write', root = write ? new URL('../web', import.meta.url).pathname : process.argv[2];
const print = s => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`;
const scripts = html => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(([, a]) => !/\bsrc=|application\/ld\+json/.test(a)).map(m => print(m[2]));
const want = [...new Set(fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith('.html')).flatMap(f => { const html = fs.readFileSync(path.join(root, f), 'utf8'), on = /<[a-z][^>]*\son[a-z]+=/.exec(html); if (on) throw new Error(`${f}: the browser will not run what stands in a tag like ${on[0]} Put it in a script.`); return scripts(html); }))];
const text = fs.readFileSync(rules, 'utf8'), line = /(script-src 'self')([^;]*);/;
if (write) fs.writeFileSync(rules, text.replace(line, (m, a) => `${a} ${want.join(' ')};`));
else { const have = line.exec(text)[2].trim().split(/\s+/), no = want.filter(h => !have.includes(h)); if (no.length) { console.log('A script inside index.html changed, and browsers would not run it. In the folder site: node build/inline.mjs --write'); process.exit(1); } }
console.log(`inline: ${want.length} scripts`);
