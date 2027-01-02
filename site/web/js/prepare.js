// Keeps the map moving while new things arrive, above all on phones.
// 1. Anything drawn for the first time needs a program on the graphics card. Waiting for it in the middle of a frame stops the map, so such an object stays out of the picture for the few frames until its program is there.
// 2. Big models are put together when the map stands still, one at a time.
// 3. What has been out of sight for a while leaves the graphics memory. Its shapes and pictures stay in the page, so it comes back by itself when it is seen again.
// 4. Phones also keep no second copy of painted surfaces: once a canvas is on the graphics card, only a packed picture of it stays in the page, and it is unpacked before the surface is drawn again.
import * as THREE from 'three';
import { U } from './city.js';

const STILL = 250, PATIENCE = 3500;   // milliseconds: how long the map has to rest before something big is built, and how long something big waits for that
const kind = o => (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isPoints ? 4 : 0) | (o.isLine ? 8 : 0) | (o.geometry?.attributes.color?.itemSize === 4 ? 16 : 0);

export class Prepare {
  constructor(city) {
    this.c = city; this.r = city.r; this.queue = []; this.busy = []; this.done = new WeakMap(); this.lights = new THREE.Scene(); this.lights.traverseVisible = f => { f(city.key); f(city.sky); };   // the lights alone: looking for them among all objects takes longer than the rest
    this.phone = city.q.lod < 1; this.moved = this.asked = this.built = this.swept = this.spent = this.now = this.passed = 0; this.usual = 17; this.tired = false; this.models = new Set(); this.packed = new WeakMap(); this.packing = false; this.packNext = 0; this.round = 1;
  }
  // state of an object's materials: true when all programs are there; otherwise they are asked for
  ok(o) {
    if (o._ready === this.round) return true; let all = true; const k = kind(o); if (this.phone) for (const t of textures(o)) if (!this.there(t)) all = false;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { let d = this.done.get(m); if (!d) this.done.set(m, d = {}); if (d[k] === 2) continue; all = false; if (!d[k]) { d[k] = 1; this.queue.push([o, m, k]); } }
    o._ready = all ? this.round : 0; return all;
  }
  // for a model that takes the place of another one: false until every part of it can be drawn
  group(g) { let all = true; g.traverse(o => { if (o.material && !this.ok(o)) all = false; }); return all; }
  // called for each object before it is drawn; children stay as they are
  gate(o) { if (this.ok(o)) { if (o._mask) { o.layers.mask = o._mask; o._mask = 0; } return; } if (!o._mask) { o._mask = o.layers.mask; o.layers.mask = 0; } }
  // The small jobs of one picture (models in steps, roofs and balconies, finishing programs) share its time: what one has used, the next one does without. Each gets a little, so that none waits for ever
  spare(want, least = 2) { return Math.max(least, Math.min(want, Math.max(14, want) - this.spent)); }
  get waiting() { return this.queue.length + this.busy.length; }
  work() {
    if (this.tired && window.rabat?.ready) { this.spent = 0; this.c.map.triggerRepaint(); return; } const t0 = performance.now(), start = !window.rabat?.ready, most = start ? 24 : this.spare(5); this.spent = 0;   // the last job of a picture: the next one starts afresh
    // finishing a program costs a moment too, and Safari does most of the work only then: so it happens here, within the time of this frame, and not in the middle of the drawing
    const late = () => performance.now() - t0 > most;
    this.busy = this.busy.filter(b => { if (late()) return true; const all = b.m.map(m => this.r.properties.get(m).currentProgram).filter(Boolean); if (!all.every(p => p.isReady())) return true; for (const p of all) p.getUniforms(); this.done.get(b.key)[b.k] = 2; return false; });
    while (this.queue.length && !late()) { const [o, key, k] = this.queue.shift(), kids = o.children; o.children = []; try { this.busy.push({ key, k, m: [...this.r.compile(o, this.c.camera, this.lights)] }); } catch (e) { this.done.get(key)[k] = 2; } o.children = kids; }
    if (this.waiting) this.c.map.triggerRepaint();
  }
  // may something big be built in this frame?
  may() {
    const t = performance.now(); if (t - this.built < 200) return false; if (t - this.asked > 1000) this.since = t; this.asked = t;
    if (this.c.map.isMoving()) this.moved = t; if (window.rabat?.ready && t - this.moved < STILL && t - this.since < PATIENCE) return false; this.built = t; return true;
  }
  // the same as a promise, for work that waits outside the frames
  async rest() { while (!this.may()) await new Promise(r => setTimeout(r, 60)); }
  // once per frame: has the map moved?
  // tired: the picture before took long while the map moves. What can wait then lets up to two pictures pass, so that a flight stays smooth on slow devices. Long means longer than usual: a phone that saves power never draws more than 30 pictures a second
  look() { const t = performance.now(), gone = t - this.now; this.now = t; if (this.c.map.isMoving()) this.moved = t; this.usual = Math.min(gone, this.usual + .1); this.tired = this.moved === t && gone > Math.max(32, this.usual * 1.5) && this.passed < 2; this.passed = this.tired ? this.passed + 1 : 0; }
  // _at: when an object was last in the picture (scene.js writes it in every frame, so that also a short glimpse counts)
  // every few seconds: what nobody has seen for a while gives its memory back
  sweep(groups) {
    const t = performance.now(); if (t - this.swept < (this.phone ? 1000 : 3000)) return; this.swept = t; const wait = this.phone ? 6000 : 90000; let n = 0;
    if (this.phone) this.thin();
    for (const g of groups) if (!g.userData.lent && n < (this.phone ? 8 : 3) && g._at > (g._freed || 0) && t - g._at > wait) { n++; g._freed = g._at; this.free(g); }
  }
  // Whoever walks is stopped by the shapes themselves, so they must be in the page: what was lent to the graphics card is built again, and nothing is lent until the walk is over.
  onFoot(on) { this.foot = on; if (on) for (const m of [...this.models]) if (m.group().userData.lent) m.drop(); }
  // detailed models on phones: together they get a fixed share of the memory. Whoever moves quickly leaves many behind, and the one seen longest ago goes first
  thin() {
    let sum = 0; const t = performance.now(), L = [...this.models]; for (const m of L) sum += m.bytes ||= weigh(m.group()); L.sort((a, b) => a.seen() - b.seen());
    for (const m of L) { const gone = t - m.seen(); if (m.keep || m.group().visible && m.shown() || gone < 2500 || sum <= BUDGET && !(m.group().userData.lent && gone > AWAY)) continue; sum -= m.bytes; m.drop(); }
  }
  free(g) {
    const keep = new Set(Object.values(U).map(u => u.value)); this.c.scene.traverseVisible(o => { if (o.material) for (const t of textures(o)) keep.add(t); });   // also what others in the picture still use
    g.traverse(o => { if (o.isInstancedMesh) o.dispose(); for (const q of o.userData.shapes || [o.geometry]) q?.dispose(); if (o.material) for (const t of textures(o)) if (!keep.has(t)) { if (this.r.properties.get(t).__version === t.version) t._sent = t.version; t.dispose(); } }); this.round++;
  }
  // can this picture be drawn? false while its packed copy is being unpacked
  there(t) {
    const p = this.packed.get(t.source); if (!p || t.source.data || this.r.properties.get(t).__webglTexture) return true;
    p.open ||= createImageBitmap(p.blob).then(b => { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').drawImage(b, 0, 0); b.close(); t.source.data = c; p.at = performance.now(); }, e => { console.warn('unpack', e.message); const c = document.createElement('canvas'); c.width = c.height = 1; t.source.data = c; }).finally(() => { p.open = null; this.c.map.triggerRepaint(); });
    return false;
  }
  // now and then, one canvas: its copy in the page is packed or, when that was done before, just let go
  pack() {
    const t = performance.now(); if (!this.phone || !(readable ??= faithful()) || this.packing || t < this.packNext || this.waiting || !window.rabat?.ready) return; if (this.c.map.isMoving() && t < this.packNext + 2000) return; this.packNext = t + 150;   // packing may hold up Safari for a moment: quickly one after the other while the map stands still, seldom while it moves
   
    // one look at the whole scene serves several pictures: the largest first, one each time
    const due = x => { const c = x.source.data, n = c?.getContext ? c.width * c.height : 0; return n > 65535 && x.version > 0 && (this.r.properties.get(x).__version === x.version || x._sent === x.version) && t - (this.packed.get(x.source)?.at || (x._seen ||= t)) > 1000 ? n : 0; };
    let best; while ((best = this.heap?.pop()) && !due(best));
    if (!best) { const found = new Map(); this.c.scene.traverse(o => { if (o.material) for (const x of textures(o)) if (!found.has(x)) found.set(x, due(x)); }); this.heap = [...found].filter(q => q[1]).sort((a, b) => a[1] - b[1]).slice(-12).map(q => q[0]); best = this.heap.pop(); }
    if (!best) { this.packNext = t + 1500; return; } const s = best.source, c = s.data, v = best.version, off = () => { s.data = null; c.width = c.height = 0; this.round++; }; if (this.packed.has(s)) return off();
    this.packing = true; c.toBlob(b => { this.packing = false; if (!b || best.version !== v || s.data !== c) return; this.packed.set(s, { blob: b, w: c.width, h: c.height }); off(); }, 'image/png');
  }
}
// Firefox with its strictest protection gives back pure noise instead of a canvas: then no canvas is packed. The faint noise of other browsers does not show in a picture.
let readable; const faithful = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = 'rgb(100,100,100)'; g.fillRect(0, 0, 32, 32); return g.getImageData(0, 0, 32, 32).data.every((v, i) => i % 4 === 3 || Math.abs(v - 100) < 16); };
// bytes of shapes and canvases in a model
const BUDGET = 7e7, AWAY = 15000;
// Detailed models on phones keep their shapes only once. slim: directions, colours and picture coordinates in smaller numbers, and no picture coordinates where there is no picture. lend: once a shape is on the graphics card, the page lets go of it; what has been out of sight for AWAY is dropped and built again on the next visit.
export function* slim(root) {
  const done = new Map(), small = (a, k) => {
    if (!(a?.array instanceof Float32Array) || a.isInterleavedBufferAttribute || a.usage !== THREE.StaticDrawUsage) return a; if (done.has(a)) return done.get(a); const v = a.array, n = a.count, s = a.itemSize; let r = a;
    if (k === 'normal' && s === 3) { const o = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, v[i * 3 + j])) * 127); r = new THREE.BufferAttribute(o, 4, true); }
    if (k === 'uv' && s === 2 && within(v)) r = new THREE.BufferAttribute(Uint16Array.from(v, x => Math.round(x * 65535)), 2, true);
    if (k === 'color' && s === 3 && within(v)) {   // one byte each where that is as good as exact, two for dark colours; three numbers in four places, as graphics cards like it
      const fine = coarse(v), T = fine ? Uint8Array : Uint16Array, top = fine ? 255 : 65535, o = new T(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.round(v[i * 3 + j] * top);
      r = new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(o, 4), 3, 0, true); }
    done.set(a, r); return r; };
  const L = []; root.traverse(o => { if (o.isMesh) L.push(o); });
  const bare = new Map(); for (const o of L) for (const g of shapes(o)) bare.set(g, (bare.get(g) ?? true) && [o.material].flat().every(m => m.userData.own && m.userData.own === m.onBeforeCompile && textures({ material: m }).next().done));
  for (const [g, no] of bare) { yield; if (no && g.attributes.uv) g.deleteAttribute('uv'); for (const k of ['normal', 'color', 'uv']) if (g.attributes[k]) { const a = small(g.attributes[k], k); if (a !== g.attributes[k]) g.setAttribute(k, a); } }
}
const within = v => { for (let i = 0; i < v.length; i++) if (!(v[i] >= 0 && v[i] <= 1)) return false; return true; }, coarse = v => { for (let i = 0; i < v.length; i++) { const x = v[i] * 255; if (Math.abs(Math.round(x) - x) > .12 + v[i] * 1.2) return false; } return true; };
const shapes = o => o.userData.shapes || [o.geometry], KNOWN = ['position', 'normal', 'uv', 'color'];
export function lend(root) {
  const go = a => { a = a?.data || a; if (a && a.usage === THREE.StaticDrawUsage) a.onUpload(function () { this.array = new this.array.constructor(0); }); };
  root.traverse(o => { if (o.isMesh) for (const g of shapes(o)) if (Object.keys(g.attributes).every(k => KNOWN.includes(k))) { if (!g.boundingSphere) g.computeBoundingSphere(); for (const k in g.attributes) go(g.attributes[k]); go(g.index); } }); root.userData.lent = true;
}
export function weigh(g) { const seen = new Set(); let n = 1; const add = a => { const x = a?.data?.array || a?.array; if (x && !seen.has(x.buffer)) { seen.add(x.buffer); n += x.buffer.byteLength; } }; g.traverse(o => { if (o.geometry) for (const q of shapes(o)) { for (const k in q.attributes) add(q.attributes[k]); add(q.index); } add(o.instanceMatrix); add(o.instanceColor); }); return n; }
// the pictures an object is drawn with
function* textures(o) { for (const m of Array.isArray(o.material) ? o.material : [o.material]) { for (const k in m) if (m[k]?.isTexture && !m[k].isRenderTargetTexture) yield m[k]; for (const k in m.uniforms) { const x = m.uniforms[k]?.value; if (x?.isTexture && !x.isRenderTargetTexture) yield x; } } }
// MapLibre gives each of its up to 30 ground pictures a depth buffer of its own (4 MB each). They are drawn one after the other, so one is enough
export function oneDepth(map) {
  const P = map.painter?.renderToTexture?.pool, x = P?._context; if (!P?._createObject || !x?.createRenderbuffer || P._one) return; P._one = true; const make = P._createObject; let one = null;
  for (const o of P._objects || []) { const d = o.fbo.depthAttachment, had = d.get(); if (!one) one = had; else if (had !== one) { d.set(one); x.gl.deleteRenderbuffer(had); } }
  P._createObject = function (...a) { const own = x.createRenderbuffer; x.createRenderbuffer = function (...b) { return one ||= own.apply(this, b); }; try { return make.apply(this, a); } finally { x.createRenderbuffer = own; } };
}
// MapLibre works out in every picture where each of its tiles lies on each piece of ground. That changes only when other pieces of ground come into the picture
export function sameGround(map) {
  const T = map.terrain?.tileManager; if (!T?._getTerrainCoordsForRegularTile || T._same) return; const work = T._getTerrainCoordsForRegularTile; let keys = null, n = 0, sign = ''; const known = T._same = new Map();
  T._getTerrainCoordsForRegularTile = function (id) {
    const k = this._renderableTilesKeys; if (k !== keys || k.length !== n) { keys = k; n = k.length; const s = k.join(); if (s !== sign) { sign = s; known.clear(); } }
    const q = id.key + '/' + id.canonical.z; let r = known.get(q); if (!r) known.set(q, r = work.call(this, id)); return r;
  };
}
// tells the graphics card about the first n entries only, and about nothing when there are none
export const send = (a, n) => { if (!a || !n) return; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
