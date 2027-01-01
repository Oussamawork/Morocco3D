// The look of the map in one place: colours of sky, haze, water, drawn map and time bar, plus logo and tab icons. look.css holds the page's side.
// Pairs are [day, night]; sky is [day, sun on the horizon, night]; hor has the night fog as a fourth. amb, airN, seaN, shineN and dome are light in the 3D layer, 0 to 1.
const svg = (c, s, v = 24) => `<svg class="${c}" viewBox="0 0 ${v} ${v}" aria-hidden="true">${s}</svg>`;
const NOW = {
  halo: '#0a2146', bg: ['#14324c', '#040c18'], land: ['#efe9dc', '#101d33'], park: ['#bdd8a6', '#12302e'], sand: ['#f3e2b3', '#2a2f3a'], water: ['#6fa9cf', '#08172e'],
  sky: ['#4f9be0', '#4a6fb0', '#050b1c'], hor: ['#cfe6f5', '#ff9d62', '#1a2c52', '#0d1a33'], out: [19, 27, 41], hue: 0,
  dome: [.35, .45, .85], amb: [.10, .13, .24], air: [.80, .88, .94], airN: [.055, .10, .20], sea: [.03, .22, .33], seaN: [.008, .03, .075], shine: [.55, .72, .86], shineN: [.03, .07, .16],
  track: ['#7fb7ea', '#f7b27c', '#d9694c', '#4a4a86', '#1c2c5a'],
};
const ICONS = {
  guide: svg('ic', '<path d="M5 21V11a7 7 0 0 1 14 0v10zM12 21v-6"/>'), scenes: svg('ic', '<path d="M12 3l2.3 6.7L21 12l-6.700 2.300L12 21l-2.300-6.700L3 12l6.700-2.300z"/>'),
  layers: svg('ic', '<path d="M12 3.500 21 8.500l-9 5-9-5zM4 13l8 4.500 8-4.500"/>'), about: svg('ic', '<path d="M4 4h16v16H4zM12 11v5M12 7.600v.8"/>'),
};
const title = { en: 'Rabat 3D', fr: 'Rabat 3D', ar: 'الرباط 3D' };
const star = (c, R, r) => { let d = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${(c + k * Math.sin(a)).toFixed(2)} ${(c - k * Math.cos(a)).toFixed(2)}`; } return d + 'z'; };
const LOOKS = {
  // the ramparts and Hassan Tower
  wall: { title, icons: ICONS, halo: '#2a1405', bg: ['#5b5a48', '#0c0603'], land: ['#f0dcb4', '#21140b'], park: ['#b9bd7c', '#232411'], sand: ['#f8e6bd', '#33200f'], water: ['#5f9f9d', '#0b1716'],
    sky: ['#6fa9b8', '#a8705a', '#0b0504'], hor: ['#f6e3bf', '#ff9a4a', '#4a2a14', '#1f120a'], out: [38, 27, 19], hue: -14,
    dome: [.72, .50, .34], amb: [.165, .13, .105], air: [.95, .88, .74], airN: [.105, .068, .045], sea: [.03, .25, .27], seaN: [.018, .034, .034], shine: [.78, .80, .74], shineN: [.16, .09, .045],
    track: ['#fff0c4', '#f08a2e', '#a5351a', '#5c2a1c', '#2b1708'],
    mark: svg('mark', '<path fill="currentColor" fill-rule="evenodd" d="M6 31V7.500h20V31zM10 27.500h3.600v-4.200a1.800 1.800 0 0 0-3.600 0zm8.400 0H22v-4.200a1.800 1.800 0 0 0-3.600 0zM13 18h6v-3.700a3 3 0 0 0-6 0z"/><path fill="currentColor" d="M6 6.200V2.400L8 1l2 1.400v3.800zM11.330 6.200V2.400l2-1.400 2 1.400v3.800zM16.670 6.200V2.400l2-1.400 2 1.400v3.800zM22 6.200V2.400L24 1l2 1.400v3.800z"/>', 32) },
  // zellige and the green roofs of the Mausoleum
  zellige: { title, icons: ICONS, halo: '#04231a', bg: ['#1c5148', '#03100c'], land: ['#f1f3ee', '#0e2a21'], park: ['#a5d2b0', '#11402e'], sand: ['#efe7cc', '#26362a'], water: ['#4fb0a5', '#06201c'],
    sky: ['#3fa6b5', '#5f8f9a', '#020d0a'], hor: ['#dcf3ec', '#f5b871', '#12473a', '#0a2a22'], out: [20, 36, 30], hue: 20,
    dome: [.36, .68, .58], amb: [.085, .145, .14], air: [.84, .94, .91], airN: [.03, .088, .078], sea: [.01, .30, .30], seaN: [.006, .045, .038], shine: [.58, .84, .82], shineN: [.03, .115, .09],
    track: ['#8ad0b9', '#e9bd5c', '#c4802c', '#2c6b58', '#0b3a2c'],
    mark: svg('mark', `<path fill="currentColor" d="${star(16, 15.5, 11.9)}"/><path fill="none" stroke="var(--gold)" stroke-width="1.300" d="${star(16, 12, 9.200)}"/><path fill="var(--gold)" d="M12.500 22V12h7v10zM12.500 11V9.500h1.800V11zM15.100 11V9.500h1.800V11zM17.700 11V9.500h1.800V11z"/>`, 32) },
  // the Rabat carpet
  carpet: { title, icons: ICONS, halo: '#33060f', bg: ['#4d4a50', '#0d0408'], land: ['#f7e9dc', '#26101a'], park: ['#c3cf9f', '#222417'], sand: ['#f6dcb0', '#38202a'], water: ['#6b98b0', '#10101f'],
    sky: ['#6e9fc0', '#a86a80', '#0c0410'], hor: ['#fbe0d0', '#ff8a5c', '#4c1b36', '#1f0d18'], out: [38, 22, 30], hue: -20,
    dome: [.70, .42, .60], amb: [.155, .115, .155], air: [.95, .87, .84], airN: [.10, .05, .085], sea: [.05, .22, .32], seaN: [.03, .02, .05], shine: [.80, .76, .80], shineN: [.15, .055, .10],
    track: ['#ffd9a0', '#f2a71b', '#d9542b', '#6e1f3a', '#40101f'],
    mark: svg('mark', '<path fill="var(--w2)" d="M14 1h4v3h3v3h3v3h3v3h3v6h-3v3h-3v3h-3v3h-3v3h-4v-3h-3v-3H8v-3H5v-3H2v-6h3v-3h3V7h3V4h3z"/><path fill="var(--w1)" d="M14 6h4v3h3v3h3v2.500h2v3h-2V20h-3v3h-3v3h-4v-3h-3v-3H8v-2.500H6v-3h2V12h3V9h3z"/><path fill="var(--w3)" d="M14.500 11h3v2h2v1.500h2v3h-2V19h-2v2h-3v-2h-2v-1.500h-2v-3h2V13h2z"/>', 32) },
};
const name = new URLSearchParams(location.search).get('look');
export const L = { ...NOW, ...LOOKS[name] };
const root = document.documentElement; if (LOOKS[name]) { root.dataset.look = name; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'look.css'; document.head.append(l); }
// light panels by day for reading outdoors, dark ones after dusk; a gap between the two switches keeps it from flickering at the border
let dark = null;
export function lookNight(n) { const d = dark ? n > .4 : n > .55; if (d !== dark) { dark = d; root.dataset.time = d ? 'night' : 'day'; } }
