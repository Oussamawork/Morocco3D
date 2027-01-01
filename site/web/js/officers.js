// Police cars in the colours of the force and the emblem, for the police headquarters and the Parliament.
// The officers are in crew.js. All of them are an illustration. They never show who stands where, and nothing about guarding a place belongs here.
import { canvas } from './hassan.js';
import { carShape } from './streets.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const starPath = (g, x, y, r, in_ = .382) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, k = i % 2 ? r * in_ : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); };
export const pentagram = (g, x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 4 / 5; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.stroke(); };
// half the outline of the emblem's shield, from the tip up the side to the flared corner and along the hollow top; in units of half its width, y up
const HALF = [[0, -1.38], [.2, -1.22], [.44, -.92], [.66, -.52], [.82, -.08], [.91, .34], [.94, .7], [1, 1], [.76, .87], [.5, .78], [.25, .73], [0, .72]];
export const SHIELD = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
export function emblem(g, w, h, crown = true) {   // centre of the shield at 62 % of the height
  const u = w * .47, X = x => w / 2 + x * u, Y = y => h * .6 - y * u, trace = k => { g.beginPath(); SHIELD.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x * k), Y(y * k))); g.closePath(); };
  trace(1); g.fillStyle = '#b79a62'; g.fill(); trace(.93); g.fillStyle = '#e0c68e'; g.fill(); trace(.83); g.fillStyle = '#b5202b'; g.fill();
  g.save(); trace(.83); g.clip(); g.fillStyle = '#1c6b43'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s), Y(.9)); g.lineTo(X(s * .72), Y(.9)); g.quadraticCurveTo(X(s * .6), Y(-.3), X(s * .05), Y(-1.2)); g.lineTo(X(s), Y(-1.3)); g.closePath(); g.fill(); }
  g.fillStyle = '#e5cf9c'; g.strokeStyle = '#e5cf9c'; g.lineWidth = u * .03; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .04), Y(-1)); g.quadraticCurveTo(X(s * .56), Y(-.5), X(s * .62), Y(.5)); g.stroke(); for (let i = 0; i < 8; i++) { const t = i / 8, x = s * (.16 + .46 * Math.sin(t * PI / 2)), y = -.86 + 1.4 * t; for (const d of [-1, 1]) { g.save(); g.translate(X(x + d * .07), Y(y + .06)); g.rotate(s * .2 + d * .55); g.beginPath(); g.ellipse(0, 0, u * .04, u * .11, 0, 0, 7); g.fill(); g.restore(); } } }
  g.restore(); pentagram(g, X(0), Y(.24), u * .36, u * .1, '#e5cf9c'); pentagram(g, X(0), Y(.24), u * .345, u * .05, '#1c6b43'); g.fillStyle = '#e5cf9c'; g.font = `700 ${u * .36}px "Geeza Pro","Noto Sans Arabic",Tahoma,sans-serif`; g.textAlign = 'center'; g.fillText('ش', X(0), Y(-.42));
  if (!crown) return; const cy = Y(.94); g.fillStyle = '#a81c26'; g.beginPath(); g.ellipse(X(0), cy, u * .4, u * .3, 0, PI, 0); g.fill(); g.fillStyle = '#d3b573'; g.fillRect(X(-.4), cy - u * .03, u * .8, u * .16); for (let i = 0; i < 5; i++) { const a = PI * (i + .5) / 5; for (let j = 1; j < 5; j++) { const k = j / 4; g.beginPath(); g.arc(X(0) - Math.cos(a) * u * .42 * Math.sqrt(1 - (k * .8) ** 2) * 1, cy - Math.sin(k * 1.3) * u * .32, u * .045, 0, 7); g.fill(); } } starPath(g, X(0), cy - u * .4, u * .12); g.fill();
}

// a car stands on height y; a turns it, 0 looks along x. A car with another body colour takes its sides from darkLivery()
export function force(THREE, K) {
  const car = (x, y, z, a, kind, body = 0xffffff) => { const g = carShape(kind), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.tint, bins = { body: [], glass: [], trim: [] }, base = y + .07; for (let i = 0; i < p.count; i += 3) { const k = t.getW(i); bins[k === 2 ? 'body' : k === 3 ? 'glass' : 'trim'].push(i); }
    for (const [k, L] of Object.entries(bins)) { const q = new THREE.BufferGeometry(), P = [], M = [], col = []; for (const i of L) for (let j = i; j < i + 3; j++) { P.push(p.getX(j), p.getZ(j), -p.getY(j)); M.push(n.getX(j), n.getZ(j), -n.getY(j)); col.push(t.getX(j), t.getY(j), t.getZ(j)); } q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); const bin = k === 'body' ? 'carbody' : k === 'glass' ? 'carglass' : 'cartrim', from = K.bins[bin]?.c.length || 0; K.put(bin, q, { x, y: base, z, ry: a, c: k === 'body' ? body : 0xffffff }); if (k === 'trim') for (let i = 0; i < col.length; i++) K.bins[bin].c[from + i] = col[i]; }
    const C = Math.cos(a), N = Math.sin(a), put = (bin, g, c) => K.put(bin, g, { x, y: base, z, ry: a, c }), top = kind === 1 ? 1.72 : 1.45, hood = kind === 1 ? .98 : .92;
    for (const s of [-1, 1]) put(body === 0xffffff ? 'livery' : 'livery2', new THREE.PlaneGeometry(...(body === 0xffffff ? [3.3, .62] : [3.7, .68])).translate(0, .62, .905).rotateY(s > 0 ? 0 : PI)); put('hood', new THREE.PlaneGeometry(1.25, .95).rotateZ(-PI / 2).rotateX(-PI / 2).rotateZ(-.16).translate(1.45, hood - .02, 0)); put('dark', K.box(.3, .07, 1.15).translate(-.45, top + .02, 0), 0x16181c); for (const s of [-1, 1]) put(s > 0 ? 'beaconG' : 'beaconR', K.box(.24, .1, .48).translate(-.45, top + .08, s * .3), 0xffffff); };
  return { car };
}

const AR = '"Geeza Pro","Noto Naskh Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif';
// the sides of the black and red cars
export const darkLivery = THREE => canvas(THREE, 1024, 192, (g, w, h) => { g.fillStyle = '#17191d'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4202c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .5, 0); g.bezierCurveTo(w * .62, 10, w * .8, 30, w, 34); g.lineTo(w, 60); g.lineTo(w * .56, 44); g.lineTo(w * .5, h * .8); g.lineTo(0, h * .8); g.fill(); g.fillStyle = '#0c7a43'; g.fillRect(0, h * .84, w, 11); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `700 62px ${AR}`; g.direction = 'rtl'; g.fillText('الأمن الوطني', w * .75, 112); g.direction = 'ltr'; g.font = '700 32px Arial,"Liberation Sans",sans-serif'; g.fillText('SÛRETÉ NATIONALE', w * .75, 150); g.save(); g.translate(w * .52, 52); emblem(g, 66, 99); g.restore(); });

export function paint(THREE) {
  const pic = (w, h, f, size) => canvas(THREE, w, h, f, size);
  return {
    livery: pic(1024, 192, (g, w, h) => { g.clearRect(0, 0, w, h); const wave = (c, a, b) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, a); g.bezierCurveTo(w * .3, a + 10, w * .6, a + 30, w, a + 62); g.lineTo(w, b + 62); g.bezierCurveTo(w * .6, b + 30, w * .3, b + 10, 0, b); g.fill(); }; wave('#c3202b', 2, 34); wave('#0c7a43', 37, 50); g.fillStyle = '#c3202b'; g.fillRect(0, h - 24, w, 22); g.fillStyle = '#fbfbf9'; g.fillRect(w * .28, 8, w * .46, h - 36); g.textAlign = 'center'; g.fillStyle = '#1b2233'; g.font = `700 84px ${AR}`; g.direction = 'rtl'; g.fillText('الأمن الوطني', w * .52, 92); g.direction = 'ltr'; g.fillStyle = '#c3202b'; g.font = '700 40px Arial,"Liberation Sans",sans-serif'; g.fillText('SÛRETÉ NATIONALE', w * .52, 142); g.save(); g.translate(w * .78, 18); emblem(g, 88, 132); g.restore(); }),
    hood: pic(256, 192, (g, w, h) => { g.clearRect(0, 0, w, h); g.lineWidth = 15; g.strokeStyle = '#c3202b'; g.beginPath(); g.moveTo(22, 40); g.quadraticCurveTo(w / 2, 205, w - 22, 40); g.stroke(); g.strokeStyle = '#0c7a43'; g.lineWidth = 7; g.beginPath(); g.moveTo(40, 36); g.quadraticCurveTo(w / 2, 172, w - 40, 36); g.stroke(); g.fillStyle = '#1b2233'; g.textAlign = 'center'; g.font = `700 50px ${AR}`; g.direction = 'rtl'; g.fillText('الشرطة', w / 2, 62); g.direction = 'ltr'; g.font = '700 38px Arial,"Liberation Sans",sans-serif'; g.fillText('POLICE', w / 2, 104); }),
  };
}
