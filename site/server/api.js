// The two live endpoints. Runs unchanged on Cloudflare Workers and in the local Node server.
const LAT = 34.02, LON = -6.83;
const json = (d, ttl, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${ttl}` } });
const get = async (u, ms = 9000, seen, more) => { const r = await fetch(u, { headers: { accept: 'application/json', 'user-agent': 'rabat-live/0.1 (non-commercial prototype)', ...more }, signal: AbortSignal.timeout(ms) }); if (seen) seen(r); if (!r.ok) throw Object.assign(new Error(new URL(u).host + ' ' + r.status), { wait: r.status === 429 ? +r.headers.get('retry-after') || 300 : 0 }); return r.json(); };

// Kept off the map on purpose: military (1) and state aircraft, and private ones whose owner asked not to be shown, by a changing address (4) or on the American list of blocked aircraft (8).
const hidden = a => (a.dbFlags & 13) || /^CN-?A/i.test(a.r || '') || /^(CNA|RMAF|FRA\d|CNV|RCH)/i.test(a.flight || '');
const num = v => Number.isFinite(v) ? v : null;
const clean = d => (d.ac || d.aircraft || []).filter(a => Number.isFinite(a.lat) && Number.isFinite(a.lon) && !hidden(a)).slice(0, 90).map(a => ({
  hex: String(a.hex).slice(0, 8), flight: String(a.flight || '').trim().slice(0, 10), reg: String(a.r || '').slice(0, 12), type: String(a.t || '').slice(0, 6), desc: String(a.desc || '').slice(0, 60),
  lat: a.lat, lon: a.lon, alt: a.alt_baro === 'ground' ? 0 : (num(a.alt_geom) === null ? null : Math.max(1, a.alt_geom - 150)) ?? num(a.alt_baro) ?? 0,   // satellite height counts from the ellipsoid, here about 45 m (150 ft) below the sea
  gs: num(a.gs), track: num(a.track) ?? num(a.true_heading), vr: num(a.baro_rate) ?? num(a.geom_rate), seen: num(a.seen_pos) ?? 0 }));

// With the key adsb.lol allows 20 requests in 30 s, 120 a minute, 300 an hour and 1,000 a day, and may take the key back after repeated refusals. So with a key all visitors and all of Cloudflare's locations
// take turns (kept.claim below): one request at a time, never two within 30 s, and after a refusal nobody asks before the time the source gives.
// adsb.fi does not support access from Cloudflare Workers, so there only adsb.lol is asked. It allows 500 requests
// a day per address, which we share with other sites on Cloudflare; a free key (secret ADSB_KEY) gives us 1,000 of our own: spread what is left over the rest of the day, between every 30 s and every 5 minutes. The page moves aircraft on in between.
const pace = (left, min) => Math.round(Math.min(300, Math.max(min, (864e5 - Date.now() % 864e5) / 1000 / Math.max(1, left))));
async function flights(onWorkers, lolKey) {
  const fi = [`adsb.fi`, `https://opendata.adsb.fi/api/v3/lat/${LAT}/lon/${LON}/dist/110`, 6], lol = ['adsb.lol', `https://api.adsb.lol/v2/point/${LAT}/${LON}/110`, 30]; let err;
  for (const [name, u, every] of onWorkers ? [lol] : [fi, lol]) try {
    let left = null, key = name === 'adsb.lol' && lolKey; const ask = () => get(u, 9000, r => { const h = r.headers.get('x-ratelimit-remaining'); left = h === null ? null : +h; }, key ? { 'x-api-key': key } : null);
    const ac = clean(await ask().catch(e => { if (!key || !/ 40[13]$/.test(e.message)) throw e; console.error('ADSB_KEY refused'); key = ''; return ask().catch(e => { e.wait = 0; throw e; }); }));   // an expired or mistyped key must not cost us the planes
    return { at: Date.now(), source: name, every: left === null ? (key ? 100 : every) : pace(key ? left - 20 : left, every), ac };   // with a key the answer may not say what is left: 100 s apart stays below 1,000 a day
  } catch (e) { err = e; }
  throw err;
}
async function weather() {
  const q = `latitude=${LAT}&longitude=${LON}&timezone=GMT&timeformat=unixtime&past_days=2&forecast_days=4`;
  const parts = { air: [`https://api.open-meteo.com/v1/forecast?${q}&hourly=temperature_2m,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,weather_code`],
    sea: [`https://marine-api.open-meteo.com/v1/marine?latitude=34.04&longitude=-6.87&timezone=GMT&timeformat=unixtime&past_days=2&forecast_days=4&hourly=wave_height,wave_direction,wave_period,sea_level_height_msl,sea_surface_temperature`],
    aq: [`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&hourly=pm10,pm2_5,dust,european_aqi`] };
  const hourly = {}, res = await Promise.allSettled(Object.entries(parts).map(async ([k, [u]]) => { const h = (await get(u).catch(() => get(u))).hourly, { time, ...v } = h; hourly[k] = { t0: time[0], v }; }));
  if (!hourly.air) throw res.find(r => r.status === 'rejected').reason;
  return { at: Date.now(), partial: Object.keys(hourly).length < 3, hourly };
}
// The usual route of a flight number, from the public Virtual Radar Server schedule data that adsb.lol serves as one small file per call sign.
// Only the call sign leaves this server. A schedule is not today's flight: the page checks it against the position and calls it usual.
const SIGN = /^\/api\/route\/([A-Z]{3}\d[A-Z0-9]{0,4})$/; let asked = [];
async function usual(sign) {
  asked = asked.filter(t => Date.now() - t < 36e5); if (asked.length >= 120) throw new Error('routes: enough for this hour'); asked.push(Date.now());
  let d; try { d = await get(`https://vrs-standing-data.adsb.lol/routes/${sign.slice(0, 2)}/${sign}.json`); } catch (e) { if (/ 404$/.test(e.message)) return { stops: null, every: 43200 }; throw e; }
  const stops = (Array.isArray(d._airports) ? d._airports : []).slice(0, 6).map(a => ({ iata: String(a.iata || '').slice(0, 3), icao: String(a.icao || '').slice(0, 4), city: String(a.location || a.name || '').slice(0, 40), lat: num(a.lat), lon: num(a.lon) })).filter(a => a.lat !== null && a.lon !== null);
  return { stops: stops.length > 1 ? stops : null, every: 43200 };
}
const ROUTES = { '/api/flights': [flights, 6], '/api/weather': [weather, 900] };
// Two rows in the same small database as the visitor totals: the last plane positions, and when the source may be asked next, followed by why it refused. Nothing about visitors is in them.
const SET = "INSERT INTO settings (name, value) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET value = excluded.value";
export const kept = db => ({
  get: async () => { const r = await db.prepare("SELECT value FROM settings WHERE name = 'flights'").first(); return r && JSON.parse(r.value); },
  put: v => db.prepare(SET).bind('flights', JSON.stringify(v)).run(),
  // null: it is our turn, and nobody else's before `until`. Otherwise the row, when it is not. One statement, so two requests can't both get the turn.
  claim: async (now, until) => await db.prepare(SET + ' WHERE CAST(settings.value AS INTEGER) <= ?3 RETURNING value').bind('flights-next', String(until), now).first() ? null : (await db.prepare("SELECT value FROM settings WHERE name = 'flights-next'").first())?.value || '',
  next: (at, why = '') => db.prepare(SET).bind('flights-next', `${Math.round(at)} ${why}`.trim()).run() });
const mem = new Map();                                            // per instance: value, time, request in flight

export async function api(path, shared, keys = {}) {
  const sign = SIGN.exec(path)?.[1], route = sign ? [() => usual(sign), 43200] : ROUTES[path]; if (!route) return json({ error: 'not found' }, 0, 404);
  if (mem.size > 400) mem.clear(); const m = mem.get(path) || {}, age = (Date.now() - (m.t || 0)) / 1000, fn = () => route[0](!!shared, keys.adsb), life = v => v?.partial ? 60 : v?.every || route[1], ttl = life(m.v);
  if (m.v && age < ttl) return json(m.v, 2);
  const stale = () => m.v && (Date.now() - m.t) / 1000 < (path.endsWith('flights') ? 420 : 6 * 3600) ? json(m.v, 2) : json({ error: 'source unavailable', why: m.why }, 0, 502);   // slightly old beats nothing, and it carries its own time
  const hit = shared && await shared.match(path); if (hit) { if (hit.ok) return hit; m.why = (await hit.json().catch(() => ({}))).why; return stale(); }
  // Only a flight that is on the map now is looked up. Otherwise a script with invented flight numbers could use up what the source and this site allow.
  if (sign && shared?.kept) { const on = await shared.kept.get().catch(() => null); if (on && Date.now() - on.at < 6e5 && !on.ac?.some(a => a.flight === sign)) return json({ error: 'not on the map' }, 0, 404); }
  if (Date.now() - (m.failed || 0) < 3e4) return stale();          // leave a source alone for a while after it refused
  // All of Cloudflare's locations share the last good answer about planes: the source counts requests per location, and one it refuses can still show what another one got.
  const kept = path === '/api/flights' && shared?.kept; let old = kept && await kept.get().catch(() => null); const take = () => { if (old && old.at > (m.t || 0)) { m.v = old; m.t = old.at; } };
  if (old && (Date.now() - old.at) / 1000 < (old.every || 30)) { mem.set(path, m); take(); const r = json(m.v, Math.max(5, Math.round((old.every || 30) - (Date.now() - old.at) / 1000))); await shared.put(path, r.clone()); return r; }
  if (keys.adsb && kept?.claim) {
    const now = Date.now(); let row = null; try { row = await kept.claim(now, now + 3e4); } catch (e) { console.error('claim', e.message); keys = {}; }      // no database, no turns: then better without the key than against its limits
    if (row !== null) {
      mem.set(path, m); take(); const [at, ...why] = row.split(' '); m.why = why.join(' ') || undefined;
      for (let i = 0; i < 4 && !m.why && !stale().ok; i++) { await new Promise(f => setTimeout(f, 700)); old = await kept.get().catch(() => null); take(); }      // nothing to show yet, but somebody is asking right now: wait for that answer
      const r = stale(), ttl = m.why ? Math.min(60, Math.max(5, Math.round((at - now) / 1000))) : 5; await shared.put(path, r.ok ? json(m.v, ttl) : json({ error: 'source unavailable', why: m.why }, ttl, 502)); return r;
    }
  }
  try {
    mem.set(path, m); m.v = await (shared ? fn() : m.p ||= fn().finally(() => { m.p = null; }));   // Workers may not await another request's work
    m.t = Date.now(); if (kept) await kept.put(m.v).catch(e => console.error('kept', e.message)); if (keys.adsb && kept?.next) await kept.next(m.t + life(m.v) * 1000).catch(e => console.error('next', e.message));
    const r = json(m.v, life(m.v)); if (shared) await shared.put(path, r.clone()); return r;
  } catch (e) { m.failed = Date.now(); m.why = String(e.message).slice(0, 80); console.error(path, m.why);   // such as 'api.adsb.lol 429': the daily limit
    if (keys.adsb && kept?.next) await kept.next(m.failed + Math.min(86400, Math.max(60, e.wait || 0)) * 1000, m.why).catch(e => console.error('next', e.message));
    take(); const r = stale(); if (shared) await shared.put(path, r.ok ? json(m.v, 60) : json({ error: 'source unavailable', why: m.why }, 60, 502)); return r; }   // no other instance asks for a minute either
}

// The map pieces of the usual first picture in one file, taken out of the bundles as packs/first.json says (build/first.mjs). get(name) gives a file from web/packs.
// In the file: the length of the list, the list (piece: bytes), then the pieces. web/js/packs.js reads it.
export async function together(all, kind, get) {
  const { files, pieces } = all[kind], from = await Promise.all(files.map(get)), head = new TextEncoder().encode(JSON.stringify(Object.fromEntries(pieces.map(([t, , , n]) => [t, n]))));
  const out = new Uint8Array(4 + head.length + pieces.reduce((a, p) => a + p[3], 0)); new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); let at = 4 + head.length;
  for (const [t, i, o, n] of pieces) { if (from[i].byteLength < o + n) throw new Error('first: ' + t); out.set(new Uint8Array(from[i], o, n), at); at += n; }
  return out;
}
