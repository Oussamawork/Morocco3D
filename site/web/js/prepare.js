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
    this.phone = city.q.lod < 1; this.moved = this.asked = this.built = this.swept = 0; this.idle = new Map(); this.packed = new WeakMap(); this.packing = false; this.packNext = 0; this.round = 1;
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
  get waiting() { return this.queue.length + this.busy.length; }
  work() {
    const t0 = performance.now(), start = !window.rabat?.ready, most = start ? 24 : 5;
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
  look() { if (this.c.map.isMoving()) this.moved = performance.now(); }
  // every few seconds: what nobody has seen for a while gives its memory back
  sweep(groups) {
    const t = performance.now(); if (t - this.swept < 3000) return; this.swept = t; const wait = this.phone ? 10000 : 90000; let n = 0;
    for (const g of groups) { if (g.visible || !g.children?.length) { this.idle.delete(g); continue; } const s = this.idle.get(g); if (s === undefined) this.idle.set(g, t); else if (s > 0 && t - s > wait && n < 3) { n++; this.idle.set(g, -1); this.free(g); } }
  }
  free(g) {
    const keep = new Set(Object.values(U).map(u => u.value)); this.c.scene.traverseVisible(o => { if (o.material) for (const t of textures(o)) keep.add(t); });   // also what others in the picture still use
    g.traverse(o => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); if (o.material) for (const t of textures(o)) if (!keep.has(t)) { if (this.r.properties.get(t).__version === t.version) t._sent = t.version; t.dispose(); } }); this.round++;
  }
  // can this picture be drawn? false while its packed copy is being unpacked
  there(t) {
    const p = this.packed.get(t.source); if (!p || t.source.data || this.r.properties.get(t).__webglTexture) return true;
    p.open ||= createImageBitmap(p.blob).then(b => { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').drawImage(b, 0, 0); b.close(); t.source.data = c; p.at = performance.now(); }, e => { console.warn('unpack', e.message); const c = document.createElement('canvas'); c.width = c.height = 1; t.source.data = c; }).finally(() => { p.open = null; this.c.map.triggerRepaint(); });
    return false;
  }
  // now and then, one canvas: its copy in the page is packed or, when that was done before, just let go
  pack() {
    const t = performance.now(); if (!this.phone || this.packing || t < this.packNext || this.waiting || !window.rabat?.ready) return; if (this.c.map.isMoving() && t < this.packNext + 3000) return; this.packNext = t + 400;
    let best = null, size = 65535; this.c.scene.traverse(o => { if (o.material) for (const x of textures(o)) { const c = x.source.data, n = c?.getContext ? c.width * c.height : 0; if (n > size && x.version > 0 && (this.r.properties.get(x).__version === x.version || x._sent === x.version) && t - (this.packed.get(x.source)?.at || (x._seen ||= t)) > 4000) { best = x; size = n; } } });
    if (!best) { this.packNext = t + 1500; return; } const s = best.source, c = s.data, v = best.version, off = () => { s.data = null; c.width = c.height = 0; this.round++; }; if (this.packed.has(s)) return off();
    this.packing = true; c.toBlob(b => { this.packing = false; if (!b || best.version !== v || s.data !== c) return; this.packed.set(s, { blob: b, w: c.width, h: c.height }); off(); }, 'image/png');
  }
}
// the pictures an object is drawn with
function* textures(o) { for (const m of Array.isArray(o.material) ? o.material : [o.material]) { for (const k in m) if (m[k]?.isTexture && !m[k].isRenderTargetTexture) yield m[k]; for (const k in m.uniforms) { const x = m.uniforms[k]?.value; if (x?.isTexture && !x.isRenderTargetTexture) yield x; } } }
// MapLibre gives each of its up to 30 ground pictures a depth buffer of its own (4 MB each). They are drawn one after the other, so one is enough
export function oneDepth(map) {
  const P = map.painter?.renderToTexture?.pool, x = P?._context; if (!P?._createObject || !x?.createRenderbuffer || P._one) return; P._one = true; const make = P._createObject; let one = null;
  for (const o of P._objects || []) { const d = o.fbo.depthAttachment, had = d.get(); if (!one) one = had; else if (had !== one) { d.set(one); x.gl.deleteRenderbuffer(had); } }
  P._createObject = function (...a) { const own = x.createRenderbuffer; x.createRenderbuffer = function (...b) { return one ||= own.apply(this, b); }; try { return make.apply(this, a); } finally { x.createRenderbuffer = own; } };
}
// tells the graphics card about the first n entries only, and about nothing when there are none
export const send = (a, n) => { if (!a || !n) return; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
