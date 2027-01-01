// The look of the map in one place: colours of sky, haze, water, drawn map and time bar, plus logo and tab icons. look.css holds the page's side.
// Pairs are [day, night]; sky is [day, sun on the horizon, night]; hor has the night fog as a fourth. amb, airN, seaN, shineN and dome are light in the 3D layer, 0 to 1.
const svg = (c, s, v = 24) => `<svg class="${c}" viewBox="0 0 ${v} ${v}" aria-hidden="true">${s}</svg>`;
const NOW = {
  halo: '#0a2146', bg: ['#14324c', '#040c18'], land: ['#efe9dc', '#101d33'], park: ['#bdd8a6', '#12302e'], sand: ['#f3e2b3', '#2a2f3a'], water: ['#6fa9cf', '#08172e'],
  sky: ['#4f9be0', '#4a6fb0', '#050b1c'], hor: ['#cfe6f5', '#ff9d62', '#1a2c52', '#0d1a33'], out: [19, 27, 41], hue: 0,
  dome: [.35, .45, .85], amb: [.10, .13, .24], air: [.80, .88, .94], airN: [.055, .10, .20], sea: [.03, .22, .33], seaN: [.008, .03, .075], shine: [.55, .72, .86], shineN: [.03, .07, .16],
  track: ['#7fb7ea', '#f7b27c', '#d9694c', '#4a4a86', '#1c2c5a'],
};
const title = { en: 'Rabat 3D', fr: 'Rabat 3D', ar: 'الرباط 3D' };
// Hassan Tower drawn from its real proportions, 16 m wide and 44 m high: flat unfinished top, net of stone, three arches, one large arch, a small door. The feet of the mosque's columns appear while the map loads.
const MARK = svg('mark', '<path fill="currentColor" fill-rule="evenodd" d="M12 35.500V1.800h4.200v.9h3.300V2H25v33.500zM14 12.800h2.500v-2.300a1.250 1.250 0 0 0-2.500 0zm3.250 0h2.500v-2.300a1.250 1.250 0 0 0-2.500 0zm3.250 0H23v-2.300a1.250 1.250 0 0 0-2.500 0zM15.1 3.9l.8 1.050-.8 1.050-.8-1.050zM17.3 3.9l.8 1.050-.8 1.050-.8-1.050zM19.5 3.9l.8 1.050-.8 1.050-.8-1.050zM21.7 3.9l.8 1.050-.8 1.050-.8-1.050zM16.2 5.15l.8 1.050-.8 1.050-.8-1.050zM18.4 5.15l.8 1.050-.8 1.050-.8-1.050zM20.6 5.15l.8 1.050-.8 1.050-.8-1.050zM15.700 23h5.600v-4a2.800 2.800 0 0 0-5.600 0zM17.600 35.500h1.800v-2.600a.9.9 0 0 0-1.800 0z"/>', 37);
// the same scene for the loading screen; its columns rise with the progress (look.css)
const dusk = { sky: ['#5b9bc4', '#5d6f96', '#090c12'], hor: ['#dbe7e6', '#f0a878', '#3a302c', '#171719'], out: [27, 28, 31], hue: 0, dome: [.50, .48, .58], amb: [.125, .125, .145], airN: [.072, .072, .082], seaN: [.014, .026, .038], shineN: [.07, .072, .09] };
const LOOKS = {
  // lime-white houses above the sandstone wall of the kasbah
  kasbah: { title, mark: MARK, ...dusk, halo: '#1e1b17', bg: ['#46565a', '#0b0c0e'], land: ['#f0ece3', '#1d1c1b'], park: ['#c2cfa8', '#1f241c'], sand: ['#ecdcbc', '#2b2722'], water: ['#86aeb8', '#0e151a'], track: ['#fbfbf8', '#e9c48e', '#a8623c', '#5b4332', '#35271c'] },
  // sandstone, oxblood and wrought iron of Avenue Mohammed V
  avenue: { title, mark: MARK, ...dusk, halo: '#2a100e', bg: ['#4b5250', '#0d0b0b'], land: ['#f2e6da', '#1f1a19'], park: ['#b9c9a2', '#1d241b'], sand: ['#ecd6b8', '#2d2521'], water: ['#82a7b3', '#10161a'], track: ['#f3dcc6', '#d99a63', '#a14a35', '#54302f', '#2c1413'] },
  // white marble and the green roof of the Mausoleum
  marble: { title, mark: MARK, ...dusk, halo: '#10201a', bg: ['#43564f', '#0a0d0c'], land: ['#f2f3f0', '#191d1b'], park: ['#b5d0b4', '#1a2a20'], sand: ['#ece4cf', '#272721'], water: ['#82b0b0', '#0c1717'], track: ['#dfe8e2', '#e0b67c', '#a8694a', '#3d5a50', '#1b3229'] },
};
// one layout, three ways of sharing out the same four glazes: tin white, manganese black, copper green, iron honey. tiles = [night, sun low, day, ground]
const Z = { title, mark: MARK, ...dusk, halo: '#2b2026', bg: ['#4a5654', '#0c0b0c'], land: ['#f0f2ee', '#1c1a1c'], park: ['#c0d3bd', '#1d2622'], sand: ['#ece2cb', '#2a2623'], water: ['#84adb0', '#0f1618'], track: ['#fff', '#e9c48e', '#a8623c', '#4a4045', '#2b2026'] };
const TONES = { black: [['#2f2028', '#e0a53e', '#2a725a', '#f8f7f4'], ['#6a5a62', '#dba343', '#5cb394', '#1d1a1c']], honey: [['#2f2028', '#a7661f', '#f8f7f4', '#e0a53e'], ['#6a5a62', '#dba343', '#f2f0eb', '#1d1a1c']], green: [['#2f2028', '#8cc9bd', '#f8f7f4', '#007267'], ['#5f5259', '#6fb3a6', '#f2f0eb', '#003c37']] };
for (const k in TONES) LOOKS['zellij-' + k] = { ...Z, tiles: TONES[k] };
const name = new URLSearchParams(location.search).get('look');
export const L = { ...NOW, ...LOOKS[name] };
const root = document.documentElement; if (LOOKS[name]) { [root.dataset.look, root.dataset.tone = ''] = name.split('-'); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'look.css'; document.head.append(l); }
// light panels by day for reading outdoors, dark ones after dusk; a gap between the two switches keeps it from flickering at the border
let dark = null;
export function lookNight(n) { const d = dark ? n > .4 : n > .55; if (d !== dark) { dark = d; root.dataset.time = d ? 'night' : 'day'; } }

// the day as a row of cut tiles: one star for each hour (two on a phone, half on a wide screen), glazed by where the sun is; no two tiles are quite the same
export function drawDay(c, alt) {
  const r = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, key = [w, h, dark, alt(0)].join(); if (!w || c.key === key) return; c.key = key; c.width = w * r; c.height = h * r;
  const g = c.getContext('2d'), n = w < 520 ? 12 : w < 1100 ? 24 : 48, s = w / n, [NIGHT, LOW, DAY, GROUND] = L.tiles[+!!dark]; g.scale(r, r);
  const star = (x, y, R) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? R * .7654 : R; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.fill(); };
  for (let i = 0; i < n; i++) { const a = alt((i + .5) / n), x = (i + .5) * s, k = Math.sin(i * 127.1) * 43758.5453, v = k - Math.floor(k); g.fillStyle = a > 8 ? DAY : a > -6 ? LOW : NIGHT; star(x, h / 2, s / 2 - .6); g.globalAlpha = .10 * v; g.fillStyle = v > .5 ? '#fff' : '#000'; star(x, h / 2, s / 2 - .6); g.globalAlpha = 1; g.fillStyle = GROUND; star(x, h / 2, s * .2); }
  // small squares where four tiles meet, cut by the edge of the strip
  g.fillStyle = L.tiles[+!!dark][1]; for (let i = 0; i <= n; i++) for (const y of [h / 2 - s / 2, h / 2 + s / 2]) { const q = s * .17; g.beginPath(); g.moveTo(i * s - q, y); g.lineTo(i * s, y - q); g.lineTo(i * s + q, y); g.lineTo(i * s, y + q); g.fill(); }
}
