// Empty or cleared ground around the fort and the Four Seasons that the map leaves as a bare photo. Outlines: OpenStreetMap; metres east and north of the fort. 2 rough grass, 3 football pitch, 4 garden, 5 the square in front of the lighthouse.
import { SQUARE } from './coast-far.js';
const C = .8965, N = .4431, K = ([x, z]) => [x * C + z * N - 339.1, x * N - z * C - 472.2];   // from the frame of kasralbahr.js
export const PITCH = (() => { const [a, b, , d] = [[-411, -620], [-378, -679], [-270, -618], [-303, -559]], c = [[-411, -620], [-378, -679], [-270, -618], [-303, -559]], m = [0, 1].map(k => c.reduce((s, p) => s + p[k], 0) / 4), L = Math.hypot(d[0] - a[0], d[1] - a[1]), W = Math.hypot(b[0] - a[0], b[1] - a[1]); return [...m, (d[0] - a[0]) / L, (d[1] - a[1]) / L, L / 2 - 2.5, W / 2 - 2.5]; })();
// the ten beds of the lighthouse square
export const BEDS = [[605.6, 671.6, 606.5, 669.4, 601.7, 667.4, 600.8, 669.6], [602, 680.5, 602.9, 678.3, 598, 676.4, 597.1, 678.6], [598.3, 689.4, 599.2, 687.2, 594.4, 685.3, 593.5, 687.5], [595, 698.4, 595.8, 696.2, 591, 694.3, 590.1, 696.5], [591.4, 707.5, 592.3, 705.3, 587.5, 703.3, 586.6, 705.5], [624.3, 720.7, 625.2, 718.5, 620, 716.5, 619.1, 718.6], [627.8, 711.7, 628.7, 709.5, 623.8, 707.6, 622.9, 709.8], [631.2, 702.7, 632.1, 700.5, 627.2, 698.6, 626.4, 700.8], [634.8, 693.8, 635.7, 691.6, 630.8, 689.6, 629.9, 691.8], [638.6, 684.9, 639.5, 682.8, 634.3, 680.7, 633.5, 682.9]].map(l => [0, 2, 4, 6].map(i => [l[i], l[i + 1]]));
// the railing above the rocks west of the square, and the wall between the promenade and the sand of the cove
export const RAIL = [[539, 621], [548, 632], [554, 639], [563, 645], [573, 648], [594, 648], [600, 651]], QUAY = [[669, 693], [738, 716], [779, 729], [845, 751], [859, 755], [876, 761], [894, 767], [912, 773], [929, 777], [965, 791]];
export const PLOTS = [
  [5, SQUARE, .24, .2], ...BEDS.map(b => [4, b, .36, .24]), [2, [[600, 651.5], [569, 710], [565.5, 709], [597, 649.8]], .3, 1.7],   // the last one: grass along the outside of the wall
  // across the avenue from the fort: houses taken down in 2026
  [2, [[-50, -101], [34, -35], [73, 14], [113, -25], [-5, -147], [-127, -296], [-148, -308], [-153, -291], [-85, -137]], .14, 1.35], [2, [[121, -15], [165, 28], [105, 82], [72, 26]], .14, 1.35], [2, [[117, 86], [140, 110], [161, 115], [206, 67], [170, 33]], .14, 1.35],
  // south of the hotel: the football pitch and the ground around it
  [3, [[-423, -622], [-380, -700], [-376, -702], [-258, -636], [-258, -531], [-262, -530]]],
  // east of the hotel, between its drive and the first houses
  [2, [[-283, -453], [-233, -430], [-174, -546], [-212, -570], [-253, -598], [-258, -590], [-258, -531], [-262, -518]], .04],
  // the slope between the hotel's terraces and the coast road
  [4, [[54, -62], [50, -78], [38, -96], [20, -105], [-28, -105], [-46, -99], [-62, -76], [-94, -64], [-124, -53], [-146, -30], [-151, 40], [-147, 92], [-138, 92], [-140.8, 40], [-135.8, -26], [-116, -41.8], [-54, -61.8], [-46, -62], [-36, -88], [-26, -95], [18, -95], [30, -88], [40, -76], [44, -62]].map(K), .2, .5],
];
