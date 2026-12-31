// Detailed versions of the biggest monuments, shown when you zoom in. Loaded before main.js; it extends the city layer.
import * as THREE from 'three';
import { CityLayer, state } from './scene.js';
import { LANDMARKS } from './models.js';
import { U, flatShadow } from './city.js';
import { buildStadium } from './stadium.js';

const DETAIL = { stadium: { build: buildStadium, angle: .24, z: 24.3, h: 50 } };
// The biggest monuments have two versions: a light one, and a detailed one that is built when you come close.
function closeUp(city, l, build, angle) {
  const body = new THREE.Group(), sunL = { value: new THREE.Vector3(0, 1, 0) }, site = { eye: U.eye, skyc: U.skyc, gnd: U.gnd, sunc: U.sunc, sunL };
  body.position.set(l.x, l.y, l.gz); body.rotation.set(Math.PI / 2, 0, angle + Math.PI / 2, 'ZYX'); body.updateMatrixWorld(true);   // model: y up, long side on x
  const put = near => { const m = build(THREE, { near, site }); m.group.traverse(o => { o.frustumCulled = false; o.updateMatrix(); o.matrixAutoUpdate = false; }); body.add(m.group); m.group.updateMatrixWorld(true); return m; };
  const far = put(false), sh = flatShadow(); sh.uniforms.base.value = l.gz - 1; l.shadow = new THREE.Group();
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
