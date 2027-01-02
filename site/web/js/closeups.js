// Detailed versions of the biggest monuments, shown when you zoom in. Loaded before main.js; it extends the city layer.
import * as THREE from 'three';
import { CityLayer, state, show } from './scene.js';
import { LANDMARKS } from './models.js';
import { U, City, flatShadow } from './city.js';
import { toLocal, toLngLat, ground } from './geo.js';
import { PLACES, inPlace } from './people-far.js';
import { grab } from './packs.js';
import { fault } from './fault.js';
import { carry } from './relief.js';
import './shade.js';
import { cull } from './cull.js';
import { slim, lend, weigh } from './prepare.js';
import { buildStadium } from './stadium.js';
import { buildHassan, buildMausoleum, KITS, clearKits } from './hassan.js';
import { Slices, finish } from './slices.js';
import { buildStadiumSite } from './stadium-site.js';
import './stadium-names.js';
import './gate-names.js';
import { buildTower, PODIUM } from './towers.js';
import { buildTheatre, GROUNDS } from './theatre.js';
import { riverBridges, liftRoads } from './bridges.js';
import { paths } from './transit.js';
import { farKasbah, Z0 } from './kasbah.js';
import { farStation, STATION } from './station-far.js';
import { farAgdal, inAgdal, AGDAL } from './agdal-far.js';
import { farPolice, POLICE } from './police-far.js';
import { farParliament, PARLIAMENT } from './parliament-far.js';
import { farCathedral, CATHEDRAL } from './cathedral-far.js';
import { farAirport, AIRPORT } from './airport-far.js';
import { farIbnSina, IBNSINA, farHM6, HM6, olderOnes } from './hospitals-far.js';
import { farMedersa, MEDERSA, farMosque, MOSQUE, inMosque } from './sale-far.js';
import { farBenAchir, BENACHIR, farAqueduct, AQUEDUCT, farHorloge, HORLOGE, apart } from './salesights-far.js';
import { farTheatreMV, THEATREMV } from './theatremv-far.js';
import { farGare, GARE } from './gare-far.js';
import { farKamra, KAMRA } from './kamra-far.js';
import { farTelecom, TELECOM } from './telecom-far.js';
import { farZoo, ZOO } from './zoo-far.js';
import { farNouzhat, NOUZHAT } from './nouzhat-far.js';
import { farMarina, MARINA } from './marina-far.js';
import { farPhare, PHARE, OLDWALL } from './phare-far.js';
import { farKasr, KASR } from './kasralbahr-far.js';
import { farRottembourg, ROTTEMBOURG, OLDTOWER } from './rottembourg-far.js';
import { PLACES3, inMedina, breach } from './medina-far.js';
import { farBank, BANK } from './bankmaroc-far.js';
import { farPoste, POSTE } from './poste-far.js';
import { farPalais, PALAIS } from './palais-far.js';
import { farAhlfas, notAhlfas, AHLFAS } from './ahlfas-far.js';
import { WAY } from './mechouar-far.js';
import { farMmvi, MMVI } from './mmvi-far.js';
import { farLibrary, LIBRARY } from './library-far.js';
import { farEssais, ESSAIS } from './essais-far.js';
import { farArcheo, ARCHEO } from './archeo-far.js';
import { farAssounna, inAssounna, ASSOUNNA } from './assounna-far.js';
import { farBeach, BEACH, farSale, SALEBEACH } from './plages-far.js';
import { farArribat, ARRIBAT } from './arribat-far.js';
import { STADES } from './stades-far.js';
import { ramparts } from './monuments.js';

// turn: direction of the model's x axis, from east. ball: radius and height used to skip it when out of view. sink: how far below z the ground around it lies.
// pad: areas of ground to level, as a circle (r, at), rectangles in the model's frame (rects) or an outline (poly); grow: metres beyond it that are level too. clear: outlines whose plain building boxes go away. more: further models on the same spot, or `at` metres from it.
// load: fetches the detailed version when someone comes near; build is then the far one only.
// at, poly and clear are metres east and north of the landmark.
const SITE = 43;   // ground level of the sports complex
const DETAIL = {
  stadium: { build: buildStadium, turn: .24 + Math.PI / 2, z: SITE + .8, h: 50, ball: [190, 20], reach: 1000, sink: .8,
    pad: [{ z: SITE, r: 205, soft: 20 }, { z: SITE, r: 138, at: [-196, -297], soft: 26 }, { z: SITE, soft: 14, poly: [[40, 180], [78, 330], [165, 372], [275, 312], [330, 236], [297, 160], [255, 80], [190, 20]] }],
    clear: [[[-450, -310], [-360, -410], [-180, -475], [-100, -440], [180, -60], [250, 60], [292, 165], [262, 200], [262, 310], [165, 356], [110, 330], [60, 240], [40, 200], [-160, 0], [-300, -120]], [[195, 340], [335, 330], [335, 390], [240, 450], [195, 445]]],
    more: { build: buildStadiumSite, turn: 0, z: SITE, ball: [560, 20], reach: 900, sink: 0 } },
  hassan: { build: buildHassan, turn: .45, z: 32.6, h: 44, ball: [230, 20], reach: 620, sink: 0, pad: [{ z: 31.9, soft: 26, turn: .45, rects: [[-105, 4, 44, 245]] }], clear: [[[-72.7, -17.3], [58.8, 46.2], [167.1, -178.1], [35.6, -241.6]]] },
  tower: { build: buildTower, turn: 0, z: 2, h: 250, ball: [170, 125], reach: 900, sink: 0, pad: [{ z: 1.9, soft: 12, poly: PODIUM }], clear: [PODIUM.map(p => p.map(v => v * 1.1))] },
  udayas: { build: farKasbah, load: () => import('./oudayas.js').then(m => m.buildKasbah), turn: 0, z: Z0, h: 22, ball: [270, 8], reach: 520, long: 130, sink: 0 },
  theatre: { build: buildTheatre, turn: 0, z: 1.4, h: 34, ball: [215, 14], reach: 700, sink: 0, pad: [{ z: 1.2, soft: 10, poly: GROUNDS }], clear: [[[-85, 60], [70, 60], [70, -30], [50, -95], [20, -95], [15, -30], [-85, -5], [-140, 20], [-140, 60]]],
    more: { build: () => ({ group: new THREE.Group(), update() {} }), load: () => import('./theatre-park.js').then(m => m.buildPark), turn: 0, z: 0, ball: [860, 0], reach: 3400, long: 500, sink: 0 } },   // the plots towards the bridge
  rabatville: { build: farStation, ...STATION },
  agdal: { build: farAgdal, ...AGDAL },
  police: { build: farPolice, ...POLICE },
  airport: { build: farAirport, ...AIRPORT },
  parlement: { build: farParliament, ...PARLIAMENT },
  cathedral: { build: farCathedral, ...CATHEDRAL },
  ibnsina: { build: farIbnSina, ...IBNSINA }, hm6: { build: farHM6, ...HM6 },
  medersa: { build: farMedersa, ...MEDERSA }, mosqueesale: { build: farMosque, ...MOSQUE },
  benachir: { build: farBenAchir, ...BENACHIR }, aqueducsale: { build: farAqueduct, ...AQUEDUCT }, horloge: { build: farHorloge, ...HORLOGE },
  theatremv: { build: farTheatreMV, ...THEATREMV },
  lighthouse: { build: farPhare, ...PHARE },
  rottembourg: { build: farRottembourg, ...ROTTEMBOURG },
  kasralbahr: { build: farKasr, ...KASR },
  bankmaroc: { build: farBank, ...BANK },
  poste: { build: farPoste, ...POSTE },
  palais: { build: farPalais, ...PALAIS, more: WAY },
  ahlfas: { build: farAhlfas, ...AHLFAS },
  gare: { build: farGare, ...GARE },
  kamra: { build: farKamra, ...KAMRA },
  telecom: { build: farTelecom, ...TELECOM },
  zoo: { build: farZoo, ...ZOO },
  nouzhat: { build: farNouzhat, ...NOUZHAT },
  beach: { build: farBeach, ...BEACH }, plagesale: { build: farSale, ...SALEBEACH },
  marina: { build: farMarina, ...MARINA },
  ...PLACES3,
  mmvi: { build: farMmvi, ...MMVI },
  bnrm: { build: farLibrary, ...LIBRARY }, essais: { build: farEssais, ...ESSAIS },
  archeo: { build: farArcheo, ...ARCHEO },
  assounna: { build: farAssounna, ...ASSOUNNA },
  arribat: { build: farArribat, ...ARRIBAT },
  ...STADES,
  mausoleum: { build: buildMausoleum, turn: .45, z: 32.6, h: 34, ball: [40, 14], reach: 620, sink: 0 },
};
// the Chellah has a slope of its own and is fetched only when someone comes near; until then the simple walls and gate stand there
const CHELLAH = { id: 'chellah', at: [-6.8216, 34.0062] }, SPOTS = [...LANDMARKS, CHELLAH];
DETAIL.chellah = { clear: [[[-146, 84], [-141, 79], [-132, 89], [-161, 113], [-168, 108]], [[-158, 58], [-140, 52], [-130, 66], [-146, 80]], [[42, 38], [60, -16], [90, -16], [90, 12], [76, 52], [60, 52]], [[126, 48], [146, 48], [146, 92], [126, 92]], [[165, 130], [179, 116], [200, 136], [185, 150]]] };
const ml = window.maplibregl;

// Metres from a point to an outline, 0 inside it.
const within = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const beyond = (p, x, y) => within(p, x, y) ? 0 : Math.min(...p.map(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); }));
// The height data still holds the old stadium's hollow and rims. Level the ground under each model that asks for it.
export function level(url, d) {                      // changes the heights in place
  const m = /^pack:\/\/dem\/(\d+)\/(\d+)\/(\d+)$/.exec(url); if (!m || m[1] < 10) return d; const [z, x, y] = m.slice(1).map(Number), n = 2 ** z;
  for (const l of LANDMARKS) for (const p of DETAIL[l.id]?.pad || []) {
    const lat = l.at[1], k = Math.cos(lat * Math.PI / 180), px = 40075017 * k / n / 256, lon = l.at[0] + (p.at?.[0] || 0) / 111320 / k, la = lat + (p.at?.[1] || 0) / 110940, far = p.r ?? Math.max(...(p.rects || p.poly).flat().map(Math.abs)) * 1.42, R = (far + p.soft + (p.grow || 0)) / px, co = Math.cos(p.turn || 0), si = Math.sin(p.turn || 0);
    const out = (e, s) => { if (p.r) return Math.hypot(e, s) - p.r; if (p.poly) return beyond(p.poly, e, -s); const u = e * co - s * si, v = e * si + s * co; return Math.min(...p.rects.map(q => Math.hypot(Math.max(q[0] - u, 0, u - q[2]), Math.max(q[1] - v, 0, v - q[3])))); };   // metres outside the levelled area
    const cx = ((lon + 180) / 360 * n - x) * 256, cy = ((.5 - Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) / Math.PI / 2) * n - y) * 256; if (cx < -R || cy < -R || cx > 256 + R || cy > 256 + R) continue;
    const o5 = p.z.call ? 0 : .5, half = p.exact ? 0 : .5; /* exact: read a slope right where the map puts the point, not half a point (16 m) beside it */ for (let j = Math.max(0, Math.floor(cy - R)); j < Math.min(256, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i < Math.min(256, cx + R); i++) {
      const t = Math.min(1, Math.max(0, 1 - (out((i + o5 - cx) * px, (j + o5 - cy) * px) - (p.grow || 0)) / p.soft)); if (!t) continue; const o = (j * 256 + i) * 4, h = d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768, to = p.z.call ? p.z((i + half - cx) * px + (p.at?.[0] || 0), (cy - j - half) * px + (p.at?.[1] || 0), h) : p.z, v = Math.round((h + (to - h) * t + 32768) * 256);
      d[o] = v >> 16; d[o + 1] = v >> 8 & 255; d[o + 2] = v & 255; }
  }
  return d;
}
if (ml?.addProtocol) { const add = ml.addProtocol; ml.addProtocol = (name, load) => add(name, name === 'pack' ? async (q, a) => { const r = await load(q, a); return q.url.startsWith('pack://dem/') ? { data: carry(level(q.url, r.data)) } : r; } : load); }
// Plain boxes from the building data that stand where a detailed model now is: fold them away.
const { build } = City.prototype, BUILT = new Set(); let layer = null;
City.prototype.build = async function (t, ...a) { await build.call(this, t, ...a); if (t.g) BUILT.add(t); for (const l of SPOTS) fold(t, l); };
const { drop: dropTile } = City.prototype; City.prototype.drop = function (t) { BUILT.delete(t); dropTile.call(this, t); t.parts = []; };   // a tile that is gone must not stay in the list: its shapes are several megabytes
// for places whose far version keeps the map's own houses: take them away once the detailed version is there
export function foldAway(l, clear) { DETAIL[l.id].clear = clear; for (const t of BUILT) if (!t.g) BUILT.delete(t); else fold(t, l); layer?.closeups.push({ update() {} }); }   // a longer list makes roofs.js look at its houses again
function fold(t, l) { if (!t.pick) return;
  const { B, V, offs } = t.pick, [X, Y] = t.org, li = t.wall.geometry.attributes.lift, ix = t.roof.geometry.index, [bw, br] = t.box.children;
  const D = DETAIL[l.id]; if (!D?.clear) return; const [lx, ly] = toLocal(...l.at); if (Math.hypot(lx - X, ly - Y) > 1800) return;
  if (D.boxed !== D.clear) { D.boxed = D.clear; D.boxes = D.clear.map(p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }); }   // most houses are far from every outline
  const inside = (x, y) => { const e = x / 10 + X - lx, n = y / 10 + Y - ly; for (let i = 0; i < D.boxes.length; i++) { const b = D.boxes[i]; if (e >= b[0] && e <= b[2] && n >= b[1] && n <= b[3] && within(D.clear[i], e, n)) return true; } return false; };
  for (let b = 0; b < t.n; b++) if (inside(V[offs[b] * 2], V[offs[b] * 2 + 1])) { li.array.fill(0, t.cw[b] * 2, t.cw[b + 1] * 2); ix.array.fill(0, t.cr[b], t.cr[b + 1]); t.sr.geometry.index.array.fill(0, t.cr[b], t.cr[b + 1]); B[b * 5 + 3] = -1e4; }
  const g = bw.geometry.attributes, p = br.geometry.attributes.spot; for (let i = 0; i < p.count; i += 4) if (inside((p.getX(i) + p.getX(i + 2)) / 2, (p.getY(i) + p.getY(i + 2)) / 2)) { g.lift.array.fill(0, i * 2, i * 2 + 8); p.array.fill(0, i * 4, i * 4 + 16); }   // a box on a roof has four corners and goes as a whole
  for (const q of [li, ix, t.sr.geometry.index, g.lift, p]) q.needsUpdate = true;
}
// The biggest monuments have two versions: a light one, and a detailed one that is built when you come close.
// land: map zoom after choosing the place in the guide or the search (half a step less on phones). From there the detailed version must show, except on weak phones.
const LAND = { stadium: 16.3, tower: 15.8, hassan: 17, mausoleum: 17.2, udayas: 17, theatre: 17, chellah: 17, rabatville: 17.4, agdal: 16.9, police: 17, airport: 17.3, parlement: 17.6, ibnsina: 16.3, hm6: 16, medersa: 19, theatremv: 17.6, gare: 16.9, kamra: 17.3 }, landing = (id, q) => { const small = q.lod < 1; return !q.light && LAND[id] ? (small ? 2.3 : 1.65) * innerHeight * 64900 / 2 ** (LAND[id] - (small ? .5 : 0)) : 0; };
// Tall buildings stand out from far away. Their detailed version shows as soon as they are this many points high on the screen, however far away they are. Small ones would not gain from it, nor does the Mohammed VI Tower: its parts are so thin that they flicker from afar (see towers.js).
const TALL = { telecom: 92, hassan: 44, ibnsina: 150, hm6: 120 }, POINTS = 30, stands = (id, q) => q.light || !TALL[id] ? 0 : TALL[id] * 1.5 * innerHeight / POINTS;
for (const l of LANDMARKS) { const d = DETAIL[l.id]; if (d?.land) LAND[l.id] = d.land; if (d?.face !== undefined) l.face = d.face; if (d?.aim) l.aim = d.aim; if (LAND[l.id]) l.land = LAND[l.id]; }   // a new place gives land and face in its own far module; aim: where to look instead of at the place itself
LANDMARKS.find(l => l.id === 'rabatville').face = 232;   // arrive looking at the entrance
LANDMARKS.find(l => l.id === 'agdal').face = 118;
LANDMARKS.find(l => l.id === 'police').face = 168;
LANDMARKS.find(l => l.id === 'airport').face = 335;
LANDMARKS.find(l => l.id === 'parlement').face = 248;
LANDMARKS.find(l => l.id === 'ibnsina').face = 160; LANDMARKS.find(l => l.id === 'hm6').face = 100;
for (const o of olderOnes) { DETAIL[o.id] = o; LAND[o.id] = o.land; Object.assign(LANDMARKS.find(l => l.id === o.id), { land: o.land, face: o.face }); }
LANDMARKS.find(l => l.id === 'medersa').face = 214;
LANDMARKS.find(l => l.id === 'theatremv').face = 334;
LANDMARKS.find(l => l.id === 'gare').face = 78;
LANDMARKS.find(l => l.id === 'kamra').face = 40;
// Many models add their lamps one by one. Lamps of one colour in one group become one object: each object drawn costs processor time in every frame.
function joinLamps(g) {
  const sets = new Map(); g.updateMatrixWorld(true);
  g.traverse(o => { const m = o.material, u = m?.userData; if (o.name !== 'lamp' || o.isInstancedMesh || !m.isMeshBasicMaterial || m.map || m.transparent || !u.c || o.children.length || !o.visible) return; const k = [o.parent.id, u.c.getHex(), u.k, m.side].join(); (sets.get(k) || sets.set(k, []).get(k)).push(o); });
  for (const s of sets.values()) { if (s.length < 3) continue; const P = [], v = new THREE.Vector3();
    for (const o of s) { const p = o.geometry.attributes.position, i = o.geometry.index, n = (i || p).count; o.updateMatrix(); for (let k = 0; k < n; k++) P.push(...v.fromBufferAttribute(p, i ? i.getX(k) : k).applyMatrix4(o.matrix).toArray()); }
    const m = new THREE.Mesh(new THREE.BufferGeometry(), s[0].material); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.name = 'lamp'; m.userData = s[0].userData; s[0].parent.add(m); for (const o of s) { o.removeFromParent(); o.geometry.dispose(); } }
}
// places whose detailed version also changes trees or paths when it is built: once is enough, so they stay
const ONCE = new Set(['zoo', 'telecom', 'nouzhat', 'beach', 'plagesale']);
function closeUp(city, l, { build, turn, ball: [r, up], reach: from, sink, long = 0, load, away, fall }) {
  const body = new THREE.Group(), sunL = { value: new THREE.Vector3(0, 1, 0) }, site = { eye: U.eye, skyc: U.skyc, gnd: U.gnd, sunc: U.sunc, sunL };
  body.position.set(l.x, l.y, l.gz); body.rotation.set(Math.PI / 2, 0, turn, 'ZYX'); body.updateMatrixWorld(true);   // model: y up
  const make = (near, build) => build(THREE, { near, site, lite: city.q.lod < .5 }), settle = m => { joinLamps(m.group); m.group.traverse(o => { o.frustumCulled = false; o.updateMatrix(); o.matrixAutoUpdate = false; }); return m; }, place = m => { body.add(m.group); m.group.updateMatrixWorld(true); return m; };
  const detailed = function* () { let m = make(true, recipe || build); if (m.next) m = yield* m; yield; settle(m); yield; cull(m.group); if (phone) yield* slim(m.group); yield; return place(m); };
  KITS.length = 0; const far = finish(make(false, build)); clearKits(); settle(far); if (city.q.lod < 1) finish(slim(far.group)); place(far); const sh = flatShadow(); sh.uniforms.base.value = l.gz - sink; if (fall) { sh.defines = { FALL: 1 }; sh.uniforms.at = { value: new THREE.Vector2(l.x, l.y) }; sh.uniforms.fall = { value: fall }; } l.shadow = new THREE.Group();
  far.group.traverse(o => { if (!o.userData.cast && !['inner-wall', 'membrane'].includes(o.name)) return; let k; if (o.isInstancedMesh) { k = new THREE.InstancedMesh(o.geometry, sh, o.count); k.instanceMatrix = o.instanceMatrix; } else k = new THREE.Mesh(o.geometry, sh); k.matrixAutoUpdate = false; k.matrix.copy(o.matrixWorld); k.frustumCulled = false; k.renderOrder = -.5; l.shadow.add(k); });
  city.scene.add(body, l.shadow); l.body = body; l.ball = r; city.marks.push(l);
  const back = new THREE.Matrix4().copy(body.matrixWorld).invert(), ball = new THREE.Sphere(new THREE.Vector3(l.x, l.y, l.gz + up), r), nearby = Math.max(from * city.q.lod, landing(l.id, city.q) - long), reach = Math.max(nearby, stands(l.id, city.q) - long); let near = null, asked = false, recipe = null, seen = 0, set = false, due = 0, faults = 0, pause = 0; const keep = ONCE.has(l.id), phone = city.q.lod < 1;
  let held = null; const drop = () => { city.prep.models.delete(held); near.group.visible = false; city.prep.free(near.group); near.group.removeFromParent(); near = null; set = false; }, hold = () => { seen = performance.now(); const bytes = phone && weigh(near.group); if (phone && !keep && !city.prep.foot) lend(near.group); city.prep.models.add(held = { keep, bytes, group: () => near.group, shown: () => body.visible, seen: () => seen, drop }); };
  const slices = city.slices ||= new Slices(city), work = {};   // the detailed version being built, a piece in each picture
  const leave = d => { if (due) return; if (work.job && !keep && d >= reach * 2) slices.drop(work); if (near && !keep && d >= reach * 2 && performance.now() - seen > (phone ? 20000 : 120000)) drop(); };   // far away for a while: the detailed version goes, and is built again on the next visit
  const fetch = () => { asked = true; load().then(f => { recipe = f; if (due) slices.wanted.add(work); city.map.triggerRepaint(); }).catch(() => setTimeout(() => { asked = false; }, 8000)); };
  // a building that breaks keeps its simple version. It gets two more tries, 20 seconds and a minute later
  const broken = e => { due = 0; slices.wanted.delete(work); pause = ++faults > 2 ? Infinity : performance.now() + (faults > 1 ? 60000 : 20000); fault(l.id, e); }, piece = () => { try { if (!work.job) slices.start(work, detailed()); near = slices.run(work) || null; if (near) { near.group.visible = false; hold(); } } catch (e) { broken(e); } };
  // a flight is on its way here: the detailed version is fetched, built and made ready for the graphics card meanwhile, so that it stands there on arrival
  const ahead = () => { if (city.prep.tired) return; if (near && !set) set = city.prep.group(near.group); if (near) { seen = performance.now(); return; } if (load && !recipe) { if (!asked) fetch(); return; } if (slices.free(work)) piece(); };
  return { l, soon: eye => { if (eye - long < reach && performance.now() > pause) { due = performance.now() + 8000; if (!near && (!load || recipe)) slices.wanted.add(work); } }, update: () => {
    const d = away ? away(city.eye) : Math.max(0, Math.hypot(l.x - city.eye.x, l.y - city.eye.y, l.gz - city.eye.z) - long); body.visible = city.map.getZoom() > 11.5 && city.frustum.intersectsSphere(ball); if (due) { if (near && set) slices.wanted.delete(work); if (performance.now() > due || near?.group.visible) { due = 0; slices.wanted.delete(work); } } if (due && (!body.visible || d >= reach * 1.25)) { ahead(); if (!body.visible) return; } else if (!body.visible) return leave(d);
    if (!near && performance.now() > pause && d < reach * 1.25 && (d < nearby * 1.25 || window.rabat?.ready && !city.prep.waiting)) {   // from afar only once the first view stands
      if (!load || recipe) { if (slices.free(work) && (work.job || due || city.prep.may())) piece(); } else if (!asked) fetch(); }
    const fresh = near && !set; if (fresh) set = city.prep.group(near.group); const close = near && set && d < reach * (near.group.visible || fresh ? 1.1 : 1); if (close) seen = performance.now(); else leave(d); if (near) near.group.visible = close; far.group.visible = !close;
    sunL.value.copy(U.sun.value).transformDirection(back); (close ? near : far).update({ night: state.night, time: performance.now() / 1000 });
  } };
}

const { landmarks, near } = CityLayer.prototype;
CityLayer.prototype.landmarks = function () {
  layer = this;
  const mine = LANDMARKS.filter(l => DETAIL[l.id]); for (const l of mine) { const { z, h } = DETAIL[l.id]; Object.assign(l, { z, h, build: null }); }
  landmarks.call(this); this.closeups = mine.flatMap(l => { const D = DETAIL[l.id]; return [closeUp(this, l, D), ...[D.more || []].flat().map(m => closeUp(this, { id: l.id + '-site', x: l.x + (m.at?.[0] || 0), y: l.y + (m.at?.[1] || 0), gz: m.z }, m))]; });
};
CityLayer.prototype.near = function () { near.call(this); for (const c of this.closeups) try { c.update(); } catch (e) { fault(c.l?.id || 'place', e); } };   // one that breaks must not stop the others
// The road data bends the avenue and the railway over the two footbridges by the stadium; in reality they stay flat and the footbridges cross above.
const { bridges, cars, heritage } = CityLayer.prototype, FLAT = [[-6.88629, 33.95996], [-6.88966, 33.95559], [-6.88571, 33.95963], [-6.88947, 33.95535]];
CityLayer.prototype.bridges = function (decks) {
  const { models, used, lifted, heads } = riverBridges(decks); this.lifted = lifted; this.heads = heads; this.lit = [...used].filter(d => d.k !== 'rail' && d.k !== 'tram' && Math.abs(d.p[0][0] + 6.7597) > .002).map(d => d.p.map(p => toLocal(p[0], p[1])));
  for (const { id, at, base, ...m } of models) { const [x, y] = toLocal(...at); this.closeups.push(closeUp(this, { id: 'bridge-' + id, x, y, gz: 0 }, { ...m, turn: 0, sink: -base })); }
  return bridges.call(this, decks.filter(d => !used.has(d) && !FLAT.some(f => d.p.some(p => Math.abs(p[0] - f[0]) < 1.5e-4 && Math.abs(p[1] - f[1]) < 1.2e-4))));
};
// street glows on those bridges sit on the lamps of the model
const { lights } = CityLayer.prototype;
CityLayer.prototype.lights = function (roads) {
  lights.call(this, roads); if (!this.heads?.length) return; const g = this.lamps.geometry, p = g.attributes.position, c = g.attributes.color, P = [], C = [];
  const spans = this.lit.map(d => { const x = d.map(q => q[0]), y = d.map(q => q[1]); return [Math.min(...x) - 13, Math.min(...y) - 13, Math.max(...x) + 13, Math.max(...y) + 13]; });
  const on = (x, y) => this.lit.some((d, k) => x > spans[k][0] && y > spans[k][1] && x < spans[k][2] && y < spans[k][3] && d.some((a, i) => { const b = d[i + 1]; if (!b) return false; const u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(a[0] + u * t - x, a[1] + v * t - y) < 13; }));
  for (let i = 0; i < p.count; i++) if (!on(p.getX(i), p.getY(i))) { P.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(c.getX(i), c.getY(i), c.getZ(i)); }
  const w = new THREE.Color(0xffd7a0); for (const h of this.heads) { P.push(...h); C.push(w.r, w.g, w.b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
};
CityLayer.prototype.cars = function (roads) { liftRoads(roads, this.lifted); return cars.call(this, roads); };
// the old plain cable bridge goes away
CityLayer.prototype.heritage = function (...a) { const n = this.scene.children.length, r = heritage.apply(this, a); for (const o of this.scene.children.slice(n)) { let old = false; o.traverse(q => { old ||= q.isLineSegments; }); if (old) this.scene.remove(o); } return r; };

// The Chellah: its stretch of the old rampart is drawn apart, so that it can give way to the detailed version.
const { heritage: older } = CityLayer.prototype;
CityLayer.prototype.heritage = function (walls, ...a) {
  const [x, y] = toLocal(...CHELLAH.at), mine = p => Math.hypot(p[0] - x, p[1] - y - 90) < 260 && (p[0] - x) * .72 - (p[1] - y) * .7 > -210, own = { w: walls.w.filter(l => mine(l[0])), t: walls.t.filter(mine) }, still = o => { o.traverse(q => { q.frustumCulled = false; }); cull(o); this.scene.add(o); return o; };
  older.call(this, { w: walls.w.filter(l => !mine(l[0])), t: walls.t.filter(t => !mine(t)) }, ...a);
  const E = [], L = []; for (const l of own.w) for (let i = 0; i + 1 < l.length; i++) { E.push(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1]); L.push(l[i][2], 7); }
  const far = [still(ramparts(own))], shade = still(this.city.panels(E, L)), old = this.marks.filter(l => ['chellahgate', 'chellahmin', 'sala'].includes(l.id)), ball = new THREE.Sphere(new THREE.Vector3(x, y + 90, 40), 260), reach = Math.max(900 * this.q.lod, landing('chellah', this.q) - 200); let near = null, busy = false, casts = null, ready = false;
  const fetchIt = async () => {
    busy = true; let m; try { m = await import('./chellah.js'); await this.prep.rest(); } catch { setTimeout(() => { busy = false; }, 15000); return; }
    const g = new THREE.Group(), n = await (this.slices ||= new Slices(this)).whole(m.buildChellah(THREE, { near: this.q.lod > .5, site: { eye: U.eye, skyc: U.skyc, gnd: U.gnd, sunc: U.sunc, sunL: U.sun } })); if (this.q.lod < 1) await this.slices.whole(function* () { yield* slim(n.group); return true; }()); g.position.set(x, y, 0); g.rotation.x = Math.PI / 2; g.add(n.group); g.updateMatrixWorld(true); casts = new THREE.Group();
    n.group.traverse(o => { o.frustumCulled = false; o.matrixAutoUpdate = false; if (o.userData.base == null) return; const sh = flatShadow(); sh.uniforms.base.value = o.userData.base; let k; if (o.isInstancedMesh) { k = new THREE.InstancedMesh(o.geometry, sh, o.count); k.instanceMatrix = o.instanceMatrix; } else k = new THREE.Mesh(o.geometry, sh); k.matrixAutoUpdate = false; k.matrix.copy(o.matrixWorld); k.frustumCulled = false; k.renderOrder = -.5; casts.add(k); }); cull(n.group);
    this.scene.add(g, casts); near = { ...n, group: g }; g.visible = casts.visible = false; this.map.triggerRepaint();
  };
  this.closeups.push({ update: () => {
    const d = Math.max(0, Math.hypot(x - this.eye.x, y + 90 - this.eye.y, 40 - this.eye.z) - 200), on = this.map.getZoom() > 12.3; if (!near && !busy && on && d < reach * 1.25) fetchIt().catch(e => { fault('chellah', e); setTimeout(() => { busy = false; }, 60000); });
    const fresh = near && !ready; if (fresh) ready = this.prep.group(near.group); const close = !!near && ready && on && d < reach * (near.group.visible || fresh ? 1.1 : 1), sun = this.wallShade.visible && d < 3000; if (near) { near.group.visible = close && this.frustum.intersectsSphere(ball); casts.visible = near.group.visible && sun; if (near.group.visible) near.update({ night: state.night, time: performance.now() / 1000 }); }
    for (const o of far) o.visible = on && !close; shade.visible = sun; for (const l of old) { l.body.visible = !close; if (close) l.shadow.visible = false; }
  } });
};

apart(CityLayer);   // the aqueduct of Salé leaves the list of ramparts

// City walls and gates: their module comes when someone is near them, so that the first view stays light. Until then, or without a connection, the simple ones stay.
const { near: closer } = CityLayer.prototype;
CityLayer.prototype.near = function () {
  closer.call(this); const e = this.eye, w = this.wallData; if (!w || this.gates || Date.now() < (this.gatesNext || 0) || this.map.getZoom() < 14) return;
  if (w.w.some(l => l.some((p, i) => i % 8 === 0 && Math.hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z) < 1500 * this.q.lod))) this.gates = import('./gates.js').then(async m => { await this.prep.rest(); await (this.slices ||= new Slices(this)).whole(m.takeOver(this, w, closeUp)); this.map.triggerRepaint(); }).catch(x => { console.warn('gates', x); this.gates = null; this.gatesNext = Date.now() + 15000; });
};

// Faculties and engineering schools: the plain boxes stand there until someone comes near one; then faculties.js takes over. x, y: metres east and north of the map's zero.
const SCHOOLS = [[-2475, -4220], [-3405, -4619], [-3441, -4196], [-2122, -2560], [-784, -1581], [-1242, -2534], [-2961, -3479], [-3215, -3870], [-3707, -4574]], { near: study } = CityLayer.prototype;
CityLayer.prototype.near = function () {
  study.call(this); const e = this.eye; if (this.schools || !this.ready || this.map.getZoom() < 14 || e.z > 2500 || !SCHOOLS.some(s => Math.hypot(s[0] - e.x, s[1] - e.y) < 2400 * this.q.lod)) return;
  this.schools = import('./faculties.js').then(m => { m.takeOver(this, closeUp); this.map.triggerRepaint(); }).catch(x => { console.warn('faculties', x); setTimeout(() => { this.schools = null; }, 15000); });
};

// Le Carrousel, Mega Mall, the Sofitel and the Ritz-Carlton: likewise, from malls.js.
const MALLS = [[-5905, -4541], [18, -6021], [-683, -3517], [-1264, -11481]], { near: shopping } = CityLayer.prototype;
CityLayer.prototype.near = function () {
  shopping.call(this); const e = this.eye; if (this.malls || !this.ready || this.map.getZoom() < 14 || e.z > 2500 || !MALLS.some(s => Math.hypot(s[0] - e.x, s[1] - e.y) < 2600 * this.q.lod)) return;
  this.malls = import('./malls.js').then(m => { m.takeOver(this, closeUp); this.map.triggerRepaint(); }).catch(x => { console.warn('malls', x); setTimeout(() => { this.malls = null; }, 15000); });
};
// Hassan II Park: lawns, paths, sports grounds and fountains on its real slope. Until park.js has come, the ground photo shows it.
const PARK = toLocal(-6.8325, 33.999), { near: stroll } = CityLayer.prototype;
CityLayer.prototype.near = function () {
  stroll.call(this); const e = this.eye; if (this.park || !this.ready || this.map.getZoom() < 14 || e.z > 2600 || Math.hypot(PARK[0] - e.x, PARK[1] - e.y) > 600 + 2000 * this.q.lod) return;
  this.park = import('./park.js').then(async m => { await this.prep.rest(); return m.takeOver(this); }).then(() => this.map.triggerRepaint()).catch(x => { console.warn('park', x); setTimeout(() => { this.park = null; }, 15000); });
};
// its kiosks and open-air theatre: no plain boxes there
const PARKED = { id: 'park-huts', at: [-6.8325, 33.999] }, round = (x, y, r) => Array.from({ length: 10 }, (_, i) => [x + r * Math.cos(i * Math.PI / 5), y + r * Math.sin(i * Math.PI / 5)]); SPOTS.push(PARKED);
DETAIL[PARKED.id] = { clear: [...[[-255, -485], [-204, -232], [-198, -254], [-190, -9], [76, 140], [335, 352], [339, 244]].map(p => round(...p, 7)), round(354, 289, 26)] };
// The promenade on the Rabat bank of the river
const QUAY = toLocal(-6.82, 34.0246), { near: amble } = CityLayer.prototype;
CityLayer.prototype.near = function () {
  amble.call(this); const e = this.eye; if (this.riverside || !this.ready || this.map.getZoom() < 14.5 || Math.hypot(Math.max(0, Math.abs(e.x - QUAY[0]) - 1150), Math.max(0, Math.abs(e.y - QUAY[1]) - 420), e.z) > 400 + 1400 * this.q.lod) return;
  this.riverside = import('./promenade.js').then(async m => { await this.prep.rest(); return m.takeOver(this); }).then(() => this.map.triggerRepaint()).catch(x => { console.warn('promenade', x); setTimeout(() => { this.riverside = null; }, 15000); });
};

// Streets with kerbs, crossings and parked cars: fetched when the eye comes down to them, so that the first view stays light.
const { near: lower } = CityLayer.prototype;
CityLayer.prototype.near = function () { lower.call(this); if (!this.streets && !this.streetsAsked && this.ready && document.getElementById('load') === null && this.map.getZoom() > 15.6 && this.eye.z < 900) this.lowDown(); };
CityLayer.prototype.lowDown = function () { return this.streetsAsked ||= import('./streets.js').then(m => { const s = m.start(this, level); this.map.triggerRepaint(); return s; }).catch(e => { console.warn('streets', e); setTimeout(() => { this.streetsAsked = null; }, 15000); return null; }); };
// The squares before Bab El Had and the cathedral, once the streets are there.
const { near: strolling } = CityLayer.prototype;
CityLayer.prototype.near = function () { strolling.call(this); const e = this.eye; if (this.streets && !this.squares && [[-990, 20], [-74, -410]].some(p => Math.hypot(p[0] - e.x, p[1] - e.y, e.z) < 1100)) this.squares = import('./squares.js').then(async m => { await this.prep.rest(); m.start(this, level); this.map.triggerRepaint(); }).catch(x => { console.warn('squares', x); setTimeout(() => { this.squares = null; }, 15000); }); };

// The ground round the hospitals: painted over the old photo from afar, furnished with trees, lamps and railings near by.
const WARDS = [[-2212, -4470], [-3646, -4952], [-3035, -1190]], { near: tend } = CityLayer.prototype;
CityLayer.prototype.near = function () {
  tend.call(this); const e = this.eye; if (this.grounds) return this.grounds.update?.(); if (!this.ready || document.getElementById('load') || this.map.getZoom() < 13.8 || !WARDS.some(s => Math.hypot(s[0] - e.x, s[1] - e.y) < 2400)) return;
  this.grounds = {}; import('./grounds.js').then(async m => { await this.prep.rest(); this.grounds = m.start(this, level); this.map.triggerRepaint(); }).catch(x => { console.warn('grounds', x); setTimeout(() => { this.grounds = null; }, 15000); });
};
const PRAYER = [[-87, -6035], [-5858, -4480]];   // prayer rooms inside the two malls, which have no minaret
// Trees and boats come last, so that a slow line first gets the ground, the streets and the houses.
CityLayer.prototype.load = async function () {
  const bin = async f => (await grab('data/' + f)).arrayBuffer(), js = async f => (await grab('data/' + f)).json();
  if (!this.ready) { const [w, decks, roads, walls, mins] = await Promise.all([bin('water.bin'), ...['decks', 'roads', 'walls', 'minarets'].map(f => js(f + '.json'))]); this.onRails(decks); this.sea(w); this.bridges(decks); this.cars(roads); this.lights(roads); this.heritage(breach({ ...walls, w: walls.w.filter(l => !OLDWALL(l)), t: walls.t.filter(t => !OLDTOWER(t)) }), mins.filter(m => notAhlfas(m) && !inAgdal(m[0], m[1]) && !inAssounna(m[0], m[1]) && !inMedina(m[0], m[1]) && !inMosque(m[0], m[1]) && !PRAYER.some(p => Math.hypot(p[0] - m[0], p[1] - m[1]) < 25)), decks); this.ready = true; this.map.triggerRepaint(); }
  for (const t = performance.now(); !this.map.areTilesLoaded() && performance.now() - t < 3000;) await new Promise(r => setTimeout(r, 250));   // not for ever: whoever keeps moving always has a tile on its way, and saw flat trees in the photo all that time
  if (!this.woods) { const { Trees } = await import('./trees.js'); this.woods = new Trees(this); this.map.triggerRepaint(); }
};
const { near: aroundTrees } = CityLayer.prototype; CityLayer.prototype.near = function () { aroundTrees.call(this); this.woods?.update(this.eye, this.frustum, this.camera); this.boats?.update(this.eye, this.map.getZoom());
  if (this.woods && !this.sail && this.map.getZoom() > 14 && Math.hypot(this.eye.x - 270, this.eye.y - 780, this.eye.z) < 2800) this.sail = import('./boats.js').then(m => { this.boats = new m.Boats(this); this.map.triggerRepaint(); }).catch(x => { console.warn('boats', x); setTimeout(() => { this.sail = null; }, 15000); }); };
// roof photos: not sharper than the quality allows
const { photo } = City.prototype; City.prototype.photo = async function (t, id, z) { const v = Math.min(z, this.q.photo); if ((t.lv || 0) < v) return photo.call(this, t, id, v).catch(() => {}); };
const { lighter } = CityLayer.prototype; CityLayer.prototype.lighter = function () { const p = this.q.photo; lighter.call(this); this.q.photo = Math.min(p, 16); };

// People on the busiest places: fetched near them, never on weak devices. They need the streets, which say where one can walk.
const { near: among } = CityLayer.prototype, FAR = 620;
CityLayer.prototype.near = function () {
  among.call(this); if (this.people) this.people.hide(); if (!show.people || this.q.light || this.q.lod < .5 || !this.streets?.index || !this.city.visible) return;
  const e = this.eye, me = this.streets.first, c = me || this.map.getCenter(), [x, y] = me ? [me.x, me.y] : toLocal(c.lng, c.lat), far = Math.hypot(e.x - x, e.y - y, e.z - ground(...toLngLat(x, y))); if (far > FAR || !PLACES.some(p => inPlace(p, x, y, 110))) return;
  if (this.people) { try { this.people.update(x, y, far, !!me?.goal); } catch (x) { console.warn('people', x); this.people.hide(); show.people = false; } } else if (Date.now() > (this.peopleNext || 0)) { this.peopleNext = Date.now() + 15000; import('./people.js').then(async m => { await this.prep.rest(); this.people ||= new m.People(this); this.map.triggerRepaint(); }).catch(x => console.warn('people', x)); }
};
