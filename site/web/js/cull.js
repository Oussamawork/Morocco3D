// Leaves out the parts of a detailed model that are not in the picture. Each object drawn costs processor time, also when it stands behind the camera.
// Only where the points of a shape stay where its geometry says: shaders of their own, and shapes with extra data that a shader uses to move them (officers on patrol, flags), are always drawn.
import { InstancedMesh } from 'three';
const KNOWN = ['position', 'normal', 'uv', 'color', 'uv1', 'tangent'], PAD = 8;   // metres: what lies on the ground is drawn up to 3.4 m nearer to the eye than it is (streets.js, medina-life.js)
export function cull(root) {
  root.traverse(o => {
    const g = o.geometry, m = o.material; if (!o.isMesh || !g?.attributes.position || g.isInstancedBufferGeometry || Array.isArray(m) || m.isShaderMaterial || Object.keys(g.attributes).some(k => !KNOWN.includes(k))) return;
    if (o.isInstancedMesh) { if (!o.count) return; o.computeBoundingSphere(); o.boundingSphere.radius += PAD; o.setMatrixAt = function (...a) { this.frustumCulled = false; return InstancedMesh.prototype.setMatrixAt.apply(this, a); }; }
    else for (const q of o.userData.shapes || [g]) if (!q.userData.padded) { q.computeBoundingSphere(); q.boundingSphere.radius += PAD; q.userData.padded = true; }   // also of the simpler shape: on phones its points are gone once it has been drawn
    o.frustumCulled = true;
  });
}
