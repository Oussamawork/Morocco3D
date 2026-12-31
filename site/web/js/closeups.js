// Detailed versions of the biggest monuments, shown when you zoom in. Loaded before main.js; it extends the city layer.
import * as THREE from 'three';
import { CityLayer, state } from './scene.js';
import { LANDMARKS } from './models.js';
import { U, City, flatShadow } from './city.js';
import { toLocal } from './geo.js';
import { buildStadium } from './stadium.js';
import { buildHassan, buildMausoleum } from './hassan.js';

// turn: direction of the model's x axis, from east. ball: radius and height used to skip it when out of view. sink: how far below z the ground around it lies.
const DETAIL = {
  stadium: { build: buildStadium, turn: .24 + Math.PI / 2, z: 41.8, h: 50, ball: [190, 20], reach: 1000, sink: .8, pad: { z: 41, r: 190, soft: 60 } },
  hassan: { build: buildHassan, turn: .45, z: 32.6, h: 44, ball: [230, 20], reach: 620, sink: 0, pad: { z: 31.9, soft: 26, turn: .45, rects: [[-105, 4, 44, 245]] }, clear: [-73, -16, 73, 233] },   // x0, z0, x1, z1 from the tower
  mausoleum: { build: buildMausoleum, turn: .45, z: 32.6, h: 34, ball: [40, 14], reach: 620, sink: 0 },
};
const ml = window.maplibregl;

// The height data still holds the old stadium's hollow and rims. Level the ground under each model that asks for it.
async function level(url, res) {
  const m = /^pack:\/\/dem\/(\d+)\/(\d+)\/(\d+)$/.exec(url); if (!m || m[1] < 10) return res; const [z, x, y] = m.slice(1).map(Number), n = 2 ** z; let ctx, im;
  for (const l of LANDMARKS) {
    const p = DETAIL[l.id]?.pad; if (!p) continue; const [lon, lat] = l.at, k = Math.cos(lat * Math.PI / 180), px = 40075017 * k / n / 256, far = p.r ?? Math.max(...p.rects.flat().map(Math.abs)) * 1.42, R = (far + p.soft) / px, co = Math.cos(p.turn || 0), si = Math.sin(p.turn || 0);
    const out = (e, s) => { if (p.r) return Math.hypot(e, s) - p.r; const u = e * co - s * si, v = e * si + s * co; return Math.min(...p.rects.map(q => Math.hypot(Math.max(q[0] - u, 0, u - q[2]), Math.max(q[1] - v, 0, v - q[3])))); };   // metres outside the levelled area
    const cx = ((lon + 180) / 360 * n - x) * 256, cy = ((.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI / 2) * n - y) * 256; if (cx < -R || cy < -R || cx > 256 + R || cy > 256 + R) continue;
    if (!ctx) { const b = await createImageBitmap(new Blob([res.data]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = c.height = 256; ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(b, 0, 0); im = ctx.getImageData(0, 0, 256, 256); }
    const d = im.data; for (let j = Math.max(0, Math.floor(cy - R)); j < Math.min(256, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i < Math.min(256, cx + R); i++) {
      const t = Math.min(1, Math.max(0, 1 - out((i + .5 - cx) * px, (j + .5 - cy) * px) / p.soft)); if (!t) continue; const o = (j * 256 + i) * 4, h = d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768, v = Math.round((h + (p.z - h) * t + 32768) * 256);
      d[o] = v >> 16; d[o + 1] = v >> 8 & 255; d[o + 2] = v & 255; }
  }
  if (!ctx) return res; ctx.putImageData(im, 0, 0); return { ...res, data: await (await new Promise(r => ctx.canvas.toBlob(r, 'image/png'))).arrayBuffer() };
}
if (ml?.addProtocol) { const add = ml.addProtocol; ml.addProtocol = (name, load) => add(name, name === 'pack' ? async (q, a) => level(q.url, await load(q, a)) : load); }
// Plain boxes from the building data that stand where a detailed model now is: fold them away.
const { build } = City.prototype;
City.prototype.build = async function (t, ...a) {
  await build.call(this, t, ...a); const { B, V, offs } = t.pick, [X, Y] = t.org, li = t.wall.geometry.attributes.lift, ix = t.roof.geometry.index, [bw, br] = t.box.children;
  for (const l of LANDMARKS) {
    const D = DETAIL[l.id]; if (!D?.clear) continue; const [x0, y0, x1, y1] = D.clear, [lx, ly] = toLocal(...l.at), c = Math.cos(D.turn), s = Math.sin(D.turn); if (Math.hypot(lx - X, ly - Y) > 1500) continue;
    const inside = (x, y) => { const e = x / 10 + X - lx, n = y / 10 + Y - ly, u = e * c + n * s, v = e * s - n * c; return u > x0 && u < x1 && v > y0 && v < y1; };
    for (let b = 0; b < t.n; b++) if (inside(V[offs[b] * 2], V[offs[b] * 2 + 1])) { li.array.fill(0, t.cw[b] * 2, t.cw[b + 1] * 2); ix.array.fill(0, t.cr[b], t.cr[b + 1]); t.sr.geometry.index.array.fill(0, t.cr[b], t.cr[b + 1]); B[b * 5 + 3] = -1e4; }
    const g = bw.geometry.attributes, p = br.geometry.attributes.spot; for (let i = 0; i < p.count; i++) if (inside(p.getX(i), p.getY(i))) { g.lift.array.fill(0, i * 2, i * 2 + 2); p.array.fill(0, i * 4, i * 4 + 4); }
  }
};
// The biggest monuments have two versions: a light one, and a detailed one that is built when you come close.
function closeUp(city, l, { build, turn, ball: [r, up], reach: from, sink }) {
  const body = new THREE.Group(), sunL = { value: new THREE.Vector3(0, 1, 0) }, site = { eye: U.eye, skyc: U.skyc, gnd: U.gnd, sunc: U.sunc, sunL };
  body.position.set(l.x, l.y, l.gz); body.rotation.set(Math.PI / 2, 0, turn, 'ZYX'); body.updateMatrixWorld(true);   // model: y up
  const put = near => { const m = build(THREE, { near, site }); m.group.traverse(o => { o.frustumCulled = false; o.updateMatrix(); o.matrixAutoUpdate = false; }); body.add(m.group); m.group.updateMatrixWorld(true); return m; };
  const far = put(false), sh = flatShadow(); sh.uniforms.base.value = l.gz - sink; l.shadow = new THREE.Group();
  far.group.traverse(o => { if (!o.userData.cast && !['inner-wall', 'membrane'].includes(o.name)) return; let k; if (o.isInstancedMesh) { k = new THREE.InstancedMesh(o.geometry, sh, o.count); k.instanceMatrix = o.instanceMatrix; } else k = new THREE.Mesh(o.geometry, sh); k.matrixAutoUpdate = false; k.matrix.copy(o.matrixWorld); k.frustumCulled = false; k.renderOrder = -.5; l.shadow.add(k); });
  city.scene.add(body, l.shadow); l.body = body; city.marks.push(l);
  const back = new THREE.Matrix4().copy(body.matrixWorld).invert(), ball = new THREE.Sphere(new THREE.Vector3(l.x, l.y, l.gz + up), r), reach = from * city.q.lod; let near = null;
  return { update: () => {
    const d = Math.hypot(l.x - city.eye.x, l.y - city.eye.y, l.gz - city.eye.z); body.visible = city.map.getZoom() > 11.5 && city.frustum.intersectsSphere(ball); if (!body.visible) return;
    if (!near && d < reach * 1.25) near = put(true);
    const close = near && d < reach * (near.group.visible ? 1.1 : 1); if (near) near.group.visible = close; far.group.visible = !close;
    sunL.value.copy(U.sun.value).transformDirection(back); (close ? near : far).update({ night: state.night, time: performance.now() / 1000 });
  } };
}

const { landmarks, near } = CityLayer.prototype;
CityLayer.prototype.landmarks = function () {
  const mine = LANDMARKS.filter(l => DETAIL[l.id]); for (const l of mine) { const { z, h } = DETAIL[l.id]; Object.assign(l, { z, h, build: null }); }
  landmarks.call(this); this.closeups = mine.map(l => closeUp(this, l, DETAIL[l.id]));
};
CityLayer.prototype.near = function () { near.call(this); for (const c of this.closeups) c.update(); };
