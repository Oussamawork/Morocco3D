// Detailed versions of the biggest monuments, shown when you zoom in. Loaded before main.js; it extends the city layer.
import * as THREE from 'three';
import { CityLayer, state } from './scene.js';
import { LANDMARKS } from './models.js';
import { U, flatShadow } from './city.js';
import { buildStadium } from './stadium.js';

const DETAIL = { stadium: { build: buildStadium, angle: .24, z: 41.8, h: 50, pad: { z: 41, r: 190, soft: 60 } } };
const ml = window.maplibregl;

// The height data still holds the old stadium's hollow and rims. Level the ground under each model that asks for it.
async function level(url, res) {
  const m = /^pack:\/\/dem\/(\d+)\/(\d+)\/(\d+)$/.exec(url); if (!m || m[1] < 10) return res; const [z, x, y] = m.slice(1).map(Number), n = 2 ** z; let ctx, im;
  for (const l of LANDMARKS) {
    const p = DETAIL[l.id]?.pad; if (!p) continue; const [lon, lat] = l.at, k = Math.cos(lat * Math.PI / 180), px = 40075017 * k / n / 256, R = (p.r + p.soft) / px;
    const cx = ((lon + 180) / 360 * n - x) * 256, cy = ((.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI / 2) * n - y) * 256; if (cx < -R || cy < -R || cx > 256 + R || cy > 256 + R) continue;
    if (!ctx) { const b = await createImageBitmap(new Blob([res.data]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = c.height = 256; ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(b, 0, 0); im = ctx.getImageData(0, 0, 256, 256); }
    const d = im.data; for (let j = Math.max(0, Math.floor(cy - R)); j < Math.min(256, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i < Math.min(256, cx + R); i++) {
      const t = Math.min(1, Math.max(0, (p.r + p.soft - Math.hypot(i + .5 - cx, j + .5 - cy) * px) / p.soft)); if (!t) continue; const o = (j * 256 + i) * 4, h = d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768, v = Math.round((h + (p.z - h) * t + 32768) * 256);
      d[o] = v >> 16; d[o + 1] = v >> 8 & 255; d[o + 2] = v & 255; }
  }
  if (!ctx) return res; ctx.putImageData(im, 0, 0); return { ...res, data: await (await new Promise(r => ctx.canvas.toBlob(r, 'image/png'))).arrayBuffer() };
}
if (ml?.addProtocol) { const add = ml.addProtocol; ml.addProtocol = (name, load) => add(name, name === 'pack' ? async (q, a) => level(q.url, await load(q, a)) : load); }
// The biggest monuments have two versions: a light one, and a detailed one that is built when you come close.
function closeUp(city, l, build, angle) {
  const body = new THREE.Group(), sunL = { value: new THREE.Vector3(0, 1, 0) }, site = { eye: U.eye, skyc: U.skyc, gnd: U.gnd, sunc: U.sunc, sunL };
  body.position.set(l.x, l.y, l.gz); body.rotation.set(Math.PI / 2, 0, angle + Math.PI / 2, 'ZYX'); body.updateMatrixWorld(true);   // model: y up, long side on x
  const put = near => { const m = build(THREE, { near, site }); m.group.traverse(o => { o.frustumCulled = false; o.updateMatrix(); o.matrixAutoUpdate = false; }); body.add(m.group); m.group.updateMatrixWorld(true); return m; };
  const far = put(false), sh = flatShadow(); sh.uniforms.base.value = l.gz - .8; l.shadow = new THREE.Group();
  far.group.traverse(o => { if (!['inner-wall', 'membrane'].includes(o.name)) return; const k = new THREE.Mesh(o.geometry, sh); k.matrixAutoUpdate = false; k.matrix.copy(o.matrixWorld); k.frustumCulled = false; k.renderOrder = -.5; l.shadow.add(k); });
  city.scene.add(body, l.shadow); l.body = body; city.marks.push(l);
  const back = new THREE.Matrix4().copy(body.matrixWorld).invert(), ball = new THREE.Sphere(new THREE.Vector3(l.x, l.y, l.gz + 20), 190), reach = 1000 * city.q.lod; let near = null;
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
  landmarks.call(this); this.closeups = mine.map(l => closeUp(this, l, DETAIL[l.id].build, DETAIL[l.id].angle));
};
CityLayer.prototype.near = function () { near.call(this); for (const c of this.closeups) c.update(); };
