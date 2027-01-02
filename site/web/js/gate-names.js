// Names of the smaller city gates; they stay hidden until one is close. Bab Rouah and Bab El Had are in monuments.js.
import { MONUMENTS, NAMED } from './monuments.js';
import { PLACES } from './i18n.js';
import { state } from './scene.js';
const text = { almohad: ['Gate in the Almohad city wall, late 12th century', 'Porte de la muraille almohade, fin du XIIe siècle', 'باب في السور الموحدي، أواخر القرن الثاني عشر'], andalus: ['Gate in the Andalusian wall of the medina, 17th century', 'Porte de la muraille andalouse de la médina, XVIIe siècle', 'باب في السور الأندلسي للمدينة العتيقة، القرن السابع عشر'], palace: ["Ambassadors' Gate of the royal palace grounds", 'Porte des Ambassadeurs, enceinte du palais royal', 'باب ساحة القصر الملكي'] };
for (const [id, at, h, kind, en, fr, ar] of [
  ['bablaalou', [-6.84194, 34.02669], 16, 'almohad', 'Bab Laalou', 'Bab Laalou', 'باب لعلو'],
  ['babzaer', [-6.82677, 34.00614], 14, 'almohad', 'Bab Zaer', 'Bab Zaër', 'باب زعير'],
  ['babsoufara', [-6.83522, 34.01328], 17, 'palace', 'Bab Soufara', 'Bab Soufara', 'باب السفراء'],
  ['babbouiba', [-6.83712, 34.02275], 8, 'andalus', 'Bab El Bouiba', 'Bab El Bouiba', 'باب البويبة'],
  ['babchellahmedina', [-6.83308, 34.02417], 10, 'andalus', 'Bab Chellah', 'Bab Chellah', 'باب شالة'],
  ['babmellah', [-6.83081, 34.02496], 8, 'andalus', 'Bab Mellah', 'Bab Mellah', 'باب الملاح'],
]) { const t = text[kind]; NAMED.push({ id, at, h, get quiet() { return !(state.mpp < 1.3); } }); PLACES[id] = { en: [en, t[0]], fr: [fr, t[1]], ar: [ar, t[2]] }; }
// The side from which a visitor first sees a gate: bearing of the view onto its decorated front.
const FRONTS = { babrouah: 75, babelhad: 76, baboudaia: 322, bablaalou: 75, babzaer: 314, babbouiba: 337, babchellahmedina: 337, babsoufara: 345, babmellah: 330, lamrissa: 297, lakhmiss: 298, chellahgate: 45 };
for (const l of [...MONUMENTS, ...NAMED]) if (FRONTS[l.id]) Object.assign(l, { face: FRONTS[l.id], land: 18.9 });
