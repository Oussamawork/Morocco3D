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
// With the key: many visitors in many locations at the same moment, a real database, and a source that counts
{ const { DatabaseSync } = await import('node:sqlite'), { readFileSync } = await import('node:fs'), sql = new DatabaseSync(':memory:'); sql.exec(readFileSync(new URL('../server/stats.sql', import.meta.url), 'utf8'));
  const d1 = { prepare: q => { const s = sql.prepare(q); let a = []; const o = { bind: (...v) => { a = v; return o; }, first: async () => s.get(...a) ?? null, run: async () => s.run(...a) }; return o; } };
  const { kept } = await import('../server/api.js'), times = []; let mode = 'ok', dead = false, used = 0, day = -1; clock = 20000 * 864e5;
  globalThis.fetch = async (u, o) => { times.push([clock, o.headers['x-api-key']]); await new Promise(f => setTimeout(f, 1)); if (mode === 'refuse') return new Response('', { status: 429, headers: { 'retry-after': '900' } });
    const d = Math.floor(clock / 864e5); if (d !== day) { day = d; used = 0; } used++; return Response.json({ ac: [] }, { headers: { 'x-ratelimit-remaining': String(1000 - used) } }); };
  const db = kept(d1), broken = { ...db, claim: async () => { throw new Error('down'); } };
  const spot = async n => { const { api } = await import('../server/api.js?k' + n), c = new Map(); return () => api('/api/flights', { match: async p => { const h = c.get(p); return h && h[0] > clock ? h[1].clone() : undefined; }, put: async (p, r) => { c.set(p, [clock + 1000 * /max-age=(\d+)/.exec(r.headers.get('cache-control'))[1], r]); }, kept: dead ? broken : db }, { adsb: 'good' }); };
  const spots = []; for (let i = 0; i < 8; i++) spots.push(await spot(i)); const all = k => Promise.all(spots.flatMap(s => Array.from({ length: k }, s)));
  await all(10); T('80 visitors at once in 8 locations: one request', times.length === 1, times.length);
  clock += 1e3; const first = await all(1); T('and a second later everyone has the planes', first.every(r => r.status === 200), first.map(r => r.status));
  for (const end = clock + 2 * 864e5; clock < end; clock += 10e3) await all(1);      // two full days, somebody always looking
  const most = w => { let m = 0; for (let i = 0, j = 0; i < times.length; i++) { while (times[i][0] - times[j][0] >= w * 1e3) j++; m = Math.max(m, i - j + 1); } return m; }, days = {}; for (const [t] of times) days[Math.floor(t / 864e5)] = (days[Math.floor(t / 864e5)] || 0) + 1;
  const top = [most(30), most(60), most(3600), Math.max(...Object.values(days))]; console.log('     most in 30 s, a minute, an hour, a day:', top.join(', ')); T('busy for two days: below all four limits', top[0] <= 20 && top[1] <= 120 && top[2] <= 300 && top[3] < 1000, top);
  mode = 'refuse'; clock += 400e3; await all(3); const n = times.length; for (let i = 0; i < 88; i++) { clock += 10e3; await all(1); } T('refused: nobody asks again before the time it gave', times.length === n, times.length - n);
  const w = await (await spots[3]()).json(); T('and every location says why', / 429$/.test(w.why), w); mode = 'ok'; clock += 120e3; await all(1); clock += 1e3; T('then the planes come back', (await spots[5]()).status === 200 && times.length === n + 1, times.length - n);
  dead = true; clock += 1e6; const t = times.length; await (await spot('x'))(); T('without the database the key is not used', times.length === t + 1 && times[t][1] === undefined, times.slice(t)); }
process.exit(bad ? 1 : 0);
