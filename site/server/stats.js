// Visitor numbers without identities. The page reports what happened ("open", "place:hassan"); only a total per day is kept.
// Country and device are separate totals, never joined with each other or with a place. No cookie, IP address, browser text or link is stored.
export const PLACE = { essais: "Jardin d'Essais", carrousel: 'Le Carrousel mall', story: 'STORY Le Carrousel', megamall: 'Mega Mall', sofitel: 'Sofitel Rabat', ritz: 'The Ritz-Carlton Rabat', parc: 'Hassan II Park', nouzhat: 'Nouzhat Hassan Garden',arribat: 'Arribat Center', moulayhassan: 'Moulay El Hassan Stadium', almedina: 'Al Medina Stadium', zaid: 'Cheikh Zaid Hospital', enfants: "Children's Hospital", maternite: 'Souissi Maternity Hospital', specialites: 'Hospital of Specialities', moulayyoussef: 'Moulay Youssef Hospital', hm6: 'Mohammed VI University Hospital', ibnsina: 'Ibn Sina University Hospital', babrouah: 'Bab Rouah', babelhad: 'Bab El Had', baboudaia: 'Bab Oudaia', lamrissa: 'Bab Lamrissa', lakhmiss: 'Bab Lakhmiss', maalga: 'Bab Maalga', chellahgate: 'Chellah gate', chellahmin: 'Chellah minaret', sala: 'Sala Colonia', cathedral: "St Peter's Cathedral", rottembourg: 'Fort Rottembourg', khanzira: 'Borj Khanzira', borjmellah: 'Borj Mellah', benachir: 'Sidi Ben Achir', aqueducsale: 'Salé Aqueduct', horloge: 'Salé Clock Tower', telecom: 'Maroc Telecom Tower', assounna: 'Assounna Mosque', bnrm: 'National Library', mmvi: 'Mohammed VI Museum', parlement: 'Parliament', ahlfas: 'Ahl Fas Mosque', palais: 'Royal Palace', archeo: 'History Museum', theatremv: 'Mohammed V Theatre', bankmaroc: 'Bank Al-Maghrib', poste: 'Central Post Office', medersa: 'Marinid Medersa', mosqueesale: 'Great Mosque of Salé', mosqueerabat: 'Great Mosque of Rabat', marche: 'Central market', slimane: 'Moulay Slimane Mosque', pontm6: 'Mohammed VI Bridge', ponth2: 'Hassan II Bridge', zoo: 'Rabat Zoo', medinasale: 'Salé medina', airport: 'Rabat-Salé Airport', hassan: 'Hassan Tower', mausoleum: 'Mausoleum of Mohammed V', tower: 'Mohammed VI Tower', theatre: 'Royal Theatre of Rabat', stadium: 'Prince Moulay Abdellah Stadium', lighthouse: 'Rabat lighthouse', udayas: 'Kasbah of the Udayas', chellah: 'Chellah', marina: 'Bouregreg Marina', medina: 'Rabat medina', rabatville: 'Rabat Ville station', police: 'National police headquarters', agdal: 'Rabat Agdal station', gare: 'Intercity bus station', beach: 'Rabat beach', plagesale: 'Salé beach', kamra: 'Al Kamra, former bus station', kasralbahr: 'Four Seasons at Kasr Al Bahr' };
export const SCENE = { tourold: 'Tour of old Rabat', tournew: 'Tour of new Rabat', sunset: 'Sunset at the Oudayas', heritage: 'Walls and gates', bridge: 'Mohammed VI Bridge', tram: 'Tram over the Bouregreg', tower: 'The tower by night', rush: 'Morning rush in a minute', surf: 'Surf check', train: 'Board a train', flight: 'Chase a plane', match: 'Stadium lights' };
const RIDE = { tram: 'Tram', train: 'Train', flight: 'Plane' };
const PROBLEM = { nowebgl: 'Browser cannot show 3D', script: 'Program did not download', start: 'Map did not start', city: 'Buildings did not load', missing: 'Part of the map did not arrive', photo: 'Close-up photo did not load', graphics: 'Graphics chip gave up', closed: 'Phone closed the page', part: 'One part of the map broke' };
const READY = { a: 'Under 10 seconds', b: '10 to 30 seconds', c: '30 to 60 seconds', d: 'Over a minute' };
const KINDS = { open: { '': '' }, ready: READY, problem: PROBLEM, place: PLACE, scene: SCENE, ride: RIDE };      // what may be counted: a name that is not in these lists is dropped, so nobody can fill the database with invented ones

// One address may add 600 rows at once and then 20 a minute: plenty for a school or a phone network behind one address, too little for a script to use up the free 100,000 a day.
// What is over the limit is not counted, and the map never notices. An address stays in this program's memory for half an hour at most and is never stored.
const MOST = 600, MINUTE = 20 / 6e4, KEEP = MOST / MINUTE, seen = new Map(); let swept = 0;
const block = ip => ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;      // one household or phone has a whole block of the long addresses
export function room(ip, rows = 1, now = Date.now()) {
  if (now - swept > 6e4 || seen.size > 5000) { swept = now; for (const [k, v] of seen) if (now - v.t > KEEP) seen.delete(k); if (seen.size > 5000) seen.clear(); }
  const k = block(ip), v = seen.get(k) || { n: MOST, t: now }; v.n = Math.min(MOST, v.n + (now - v.t) * MINUTE); v.t = now; seen.set(k, v);
  if (v.n < rows) return false; v.n -= rows; return true;
}
// at most the first 64 letters, however much is sent
async function start64(req) { if (!req.body) return ''; const r = req.body.getReader(); let s = new Uint8Array(0); while (s.length < 65) { const { done, value } = await r.read(); if (done) break; const t = new Uint8Array(s.length + Math.min(value.length, 65)); t.set(s); t.set(value.subarray(0, 65), s.length); s = t; } r.cancel().catch(() => {}); return s.length > 64 ? '' : new TextDecoder().decode(s); }

const day = (ms = Date.now()) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
const device = ua => /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'Tablet' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android phone' : /Mobi/.test(ua) ? 'Other phone' : /Windows/.test(ua) ? 'Windows computer' : /Macintosh/.test(ua) ? 'Mac or iPad' : 'Other';

export async function count(req, env) {
  const done = new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  if (!env.COUNTS || +(req.headers.get('content-length') || 0) > 64) return done;
  const ua = req.headers.get('user-agent') || '', [kind, name = ''] = (await start64(req)).split(':');
  if (!Object.hasOwn(KINDS, kind) || !Object.hasOwn(KINDS[kind], name) || /bot|crawl|spider|preview|headless/i.test(ua) || !room(req.headers.get('cf-connecting-ip') || '', kind === 'open' ? 3 : 1)) return done;
  const rows = [[kind, name]]; if (kind === 'open') rows.push(['country', /^[A-Z]{2}$/.test(req.cf?.country || '') ? req.cf.country : 'XX'], ['device', device(ua)]);
  const add = env.COUNTS.prepare('INSERT INTO totals (day, kind, name, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (day, kind, name) DO UPDATE SET n = n + 1'), d = day();
  try { await env.COUNTS.batch(rows.map(r => add.bind(d, ...r))); } catch (e) { console.error('count', e.message); }     // the map never waits for this
  return done;
}

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const head = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" };
const css = `:root{color-scheme:light dark;--bg:#f4f6f9;--card:#fff;--ink:#14202f;--dim:#5b6675;--line:#e1e6ec;--bar:#2a78d6}@media(prefers-color-scheme:dark){:root{--bg:#0d1520;--card:#162130;--ink:#eef3f8;--dim:#a3afbd;--line:#2a3748;--bar:#3987e5}}
*{box-sizing:border-box}body{margin:0 auto;max-width:44rem;padding:20px 16px 48px;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,sans-serif}h1{font-size:1.35rem;margin:0 0 2px}h2{font-size:1rem;margin:0 0 10px}p{margin:0;color:var(--dim);font-size:.875rem}
nav{display:flex;gap:8px;margin:16px 0;flex-wrap:wrap}nav a{padding:10px 14px;border-radius:10px;background:var(--card);border:1px solid var(--line);color:var(--ink);text-decoration:none}nav a[aria-current]{background:var(--bar);border-color:var(--bar);color:#fff}
section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin:0 0 12px}.big{font-size:2.6rem;font-weight:650;line-height:1.1}
.days{display:flex;align-items:flex-end;gap:2px;height:96px;border-bottom:1px solid var(--line);margin-top:16px}.days i{flex:1;max-width:24px;margin:0 auto;background:var(--bar);border-radius:4px 4px 0 0}.ends{display:flex;justify-content:space-between;margin-top:4px}
table{width:100%;border-collapse:collapse}td{padding:7px 0;vertical-align:middle}td:first-child{width:46%;padding-inline-end:10px;overflow-wrap:anywhere}td:last-child{width:3.2em;text-align:right;font-variant-numeric:tabular-nums}td u{display:block;height:10px;min-width:3px;border-radius:0 4px 4px 0;background:var(--bar)}h2+p{margin:-6px 0 8px}`;
const page = (body, status = 200) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rabat map visitors</title><style>${css}</style>${body}`, { status, headers: head });
const RANGES = [['1', 'Today', 1], ['7', '7 days', 7], ['30', '30 days', 30], ['all', 'All', 0]];

// The private numbers page: /stats?s=KEY once, then a cookie for /stats only. The database holds just a fingerprint of that key.
export async function stats(req, env, url) {
  if (!env.COUNTS) return page('<h1>Rabat map visitors</h1><p>Counting is not switched on yet.</p>', 503);
  const given = url.searchParams.get('s'), key = given ?? /(?:^|;\s*)rs=([\w-]+)/.exec(req.headers.get('cookie') || '')?.[1] ?? '';
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))].map(v => v.toString(16).padStart(2, '0')).join('');
  if (!key || !await env.COUNTS.prepare("SELECT 1 FROM settings WHERE name = 'stats_key_sha256' AND value = ?1").bind(sha).first()) return page('<h1>Rabat map visitors</h1><p>This page is private. Open it with the full link you were given.</p>', 403);
  if (given !== null) return new Response(null, { status: 302, headers: { location: '/stats', 'set-cookie': `rs=${key}; Path=/stats; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
  const [id, , len] = RANGES.find(r => r[0] === url.searchParams.get('d')) || RANGES[1], from = len ? day(Date.now() - (len - 1) * 864e5) : '0';
  const [sum, days, first] = (await env.COUNTS.batch([
    env.COUNTS.prepare('SELECT kind, name, SUM(n) AS n FROM totals WHERE day >= ?1 GROUP BY kind, name ORDER BY n DESC, name').bind(from),
    env.COUNTS.prepare("SELECT day, n FROM totals WHERE kind = 'open' AND day >= ?1 ORDER BY day").bind(from),
    env.COUNTS.prepare("SELECT MIN(day) AS day FROM totals WHERE kind = 'open'")])).map(r => r.results);
  const of = k => sum.filter(r => r.kind === k), total = k => of(k).reduce((a, r) => a + r.n, 0), opens = total('open'), ready = total('ready'), start = first[0]?.day;
  const land = new Intl.DisplayNames(['en'], { type: 'region' }), named = (k, m) => of(k).map(r => [m[r.name] || r.name, r.n]);
  const table = (title, rows, note = '') => { const top = Math.max(...rows.map(r => r[1]), 1); return `<section><h2>${title}</h2>${note ? `<p>${note}</p>` : ''}${rows.length ? `<table>${rows.slice(0, 15).map(([a, n]) => `<tr><td>${esc(a)}</td><td><u style="width:${(n / top * 100).toFixed(1)}%"></u></td><td>${n}</td></tr>`).join('')}</table>` : '<p>Nothing yet.</p>'}</section>`; };
  let chart = ''; const by = new Map(days.map(r => [r.day, r.n])), a = len ? from : start;
  if (a && len !== 1) { const list = []; for (let t = Date.parse(a + 'T12:00Z'), e = Date.parse(day() + 'T12:00Z'); t <= e; t += 864e5) list.push(new Date(t).toISOString().slice(0, 10)); const shown = list.slice(-90), top = Math.max(...shown.map(d => by.get(d) || 0), 1);
    chart = `<div class="days" role="img" aria-label="Visits per day, most in one day: ${top}">${shown.map(d => `<i title="${d}: ${by.get(d) || 0}" style="height:${((by.get(d) || 0) / top * 100).toFixed(1)}%"></i>`).join('')}</div><div class="ends"><p>${shown[0]}</p><p>busiest day: ${top}</p><p>today</p></div>`; }
  return page(`<h1>Rabat map visitors</h1><p>${start ? `Counted since ${start}. Your own visits count too.` : 'No visits counted yet.'}</p>
<nav>${RANGES.map(([k, l]) => `<a href="/stats?d=${k}"${k === id ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
<section><h2>Visits</h2><div class="big">${opens}</div><p>One visit is one opening or reload of the map, so a person can count more than once.</p>${chart}</section>
${table('Countries', of('country').map(r => [r.name === 'XX' ? 'Unknown' : land.of(r.name), r.n]))}
${table('Devices', of('device').map(r => [r.name, r.n]))}
${table('Places opened', named('place', PLACE))}
${table('Tours and rides', [...named('scene', SCENE), ...named('ride', RIDE).map(([l, n]) => ['Rode along: ' + l, n])].sort((x, y) => y[1] - x[1]))}
${table('Time until the map was ready', Object.keys(READY).map(k => [READY[k], of('ready').find(r => r.name === k)?.n || 0]).filter(r => r[1]), `${Math.max(0, opens - ready)} of ${opens} visits left or got stuck before the map was ready.`)}
${table('Loading problems', named('problem', PROBLEM))}`);
}
