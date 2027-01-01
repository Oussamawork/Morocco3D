// Where the crowds are: lines in metres east and north of the map's centre, each with a width. crowd: people per square metre at the busiest hour. rest: how often they stop for a moment; everyone else walks.
// The figures themselves (people.js) are fetched when someone comes near one of these places.
export const PLACES = [
  { id: 'hassan', kind: 'sight', crowd: .0085, rest: .25, r: 92, line: [[680, 190], [745, 60]], look: [664, 237] },
  { id: 'consuls', kind: 'market', crowd: .075, rest: .2, r: 13, line: [[-484, 816], [-422, 710], [-385, 674], [-325, 615], [-258, 539], [-290, 503], [-363, 433], [-449, 372], [-516, 315], [-581, 264], [-649, 212], [-700, 171], [-783, 114]] },
  { id: 'babelhad', kind: 'avenue', crowd: .014, rest: .18, r: 62, line: [[-950, 20], [-850, 60]] },
  { id: 'avenue', kind: 'avenue', crowd: .028, rest: .14, r: 38, line: [[-719, -30], [-498, -620]] },
  { id: 'joulane', kind: 'avenue', crowd: .011, rest: .25, r: 48, line: [[-84, -399], [-64, -399]] },
  { id: 'beach', kind: 'beach', crowd: .008, rest: .3, r: 75, line: [[-850, 1262], [-640, 1268]] },
  { id: 'phare', kind: 'sight', crowd: .007, rest: .4, r: 20, line: [[-1317, 1030], [-1306, 1002]], look: [-1329, 1054] },
  { id: 'marina', kind: 'marina', crowd: .016, rest: .18, r: 48, line: [[712, 935], [592, 727], [700, 690]] },
];
// is a spot inside a place, or within `more` metres of it?
export function inPlace(p, x, y, more = 0) { const r = (p.r + more) ** 2, l = p.line; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], u = l[i][0] - a, v = l[i][1] - b, t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v))); if ((x - a - u * t) ** 2 + (y - b - v * t) ** 2 < r) return true; } return false; }
// For models that bring their own ground or put things in the way: push a deck { poly: [[x, y], ...], z: height }, or a spot to keep clear [x, y, radius], in the same metres, before someone comes near.
export const DECKS = [], KEEP = [];
