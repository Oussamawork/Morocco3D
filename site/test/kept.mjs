// Two Cloudflare locations, one shared row, and a source that refuses one of them: node test/kept.mjs
let row = null, asked = 0, refuse = false, clock = 1e12; Date.now = () => clock; console.error = () => {};
globalThis.fetch = async () => { asked++; return refuse ? new Response('', { status: 429 }) : Response.json({ ac: [{ hex: 'a' + asked, flight: 'RAM1', lat: 34, lon: -6.8, alt_baro: 3000, gs: 200, track: 10 }] }, { headers: { 'x-ratelimit-remaining': '400' } }); };
const place = async n => { const { api } = await import('../server/api.js?' + n), c = new Map(); return () => api('/api/flights', { match: async p => { const h = c.get(p); return h && h[0] > clock ? h[1].clone() : undefined; }, put: async (p, r) => { c.set(p, [clock + 1000 * /max-age=(\d+)/.exec(r.headers.get('cache-control'))[1], r]); }, kept: { get: async () => row && JSON.parse(row), put: async v => { row = JSON.stringify(v); } } }); };
let bad = 0; const T = (n, c, v) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : v); };
const A = await place('a'), B = await place('b'); let r = await A(), d = await r.json(); T('first location asks the source', r.status === 200 && asked === 1);
clock += 20e3; r = await B(); T('second location uses the same answer without asking', r.status === 200 && asked === 1 && (await r.json()).at === d.at, asked);
refuse = true; clock += 290e3; r = await B(); T('refused, but planes up to 7 minutes old still come', r.status === 200 && asked === 2 && (await r.json()).at === d.at, [r.status, asked]);
const n = asked; clock += 20e3; await B(); T('a refused source is left alone for a minute', asked === n, asked);
clock += 120e3; r = await B(); let w = (await r.json()).why; T('older than 7 minutes: says unavailable, and why', r.status === 502 && / 429$/.test(w), [r.status, w]); r = await B(); w = (await r.json()).why; T('the kept refusal says why too', r.status === 502 && / 429$/.test(w), w);
refuse = false; clock += 70e3; r = await A(); T('one location gets through again', r.status === 200); refuse = true; clock += 5e3; clock += 60e3; r = await B(); T('and the other one has planes too', r.status === 200, r.status); 
{ const seen = []; globalThis.fetch = async (u, o) => { const k = o.headers['x-api-key']; seen.push(k); return k === 'bad' ? new Response('', { status: 401 }) : Response.json({ ac: [] }); };
  const ask = async (n, k) => (await (await import('../server/api.js?' + n)).api('/api/flights', { match: async () => undefined, put: async () => {} }, { adsb: k })).json();
  T('a good key without a counter stays below 1,000 a day', 86400 / (await ask('d', 'good')).every < 1000); const v = await ask('e', 'bad'); T('a refused key falls back to asking without one', v.source === 'adsb.lol' && seen.at(-1) === undefined, seen); }
process.exit(bad ? 1 : 0);
