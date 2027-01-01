// Compares what someone types with the names on the map. Accents, the forms of an Arabic letter and the many ways to write a Moroccan name in Latin letters make no difference: "shella", "Chellah", "mohamed 6", "mohammed VI".
const ROMAN = { ii: 2, iii: 3, iv: 4, v: 5, vi: 6 }, SHORT = { mly: 'moulay', my: 'moulay', bd: 'boulevard', av: 'avenue', ave: 'avenue', st: 'saint' };
export const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0670\u0640]/g, '').replace(/ٱ/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[گڭ]/g, 'ك').replace(/[’`´ʿʾ]/g, "'").replace(/œ/g, 'oe');
const GAP = /[\s\-'.,()/&]+/, words = s => s.split(GAP).filter(Boolean);
// how a word sounds, roughly
const sound = w => SHORT[w] ? sound(SHORT[w]) : ROMAN[w] ? String(ROMAN[w]) : /[\u0600-\u06ff]/.test(w) ? w.replace(/^(ال|لل|وال)(?=..)/, '') : w.replace(/ph/g, 'f').replace(/[sc]h/g, 'ç').replace(/gh/g, 'g').replace(/kh/g, 'k').replace(/th/g, 't').replace(/dh/g, 'd').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/x/g, 'ks').replace(/h/g, '').replace(/ou|oo|[ow]/g, 'u').replace(/ee|[y]/g, 'i').replace(/[e]/g, 'a').replace(/(.)\1+/g, '$1');
const near = (a, b) => {                                            // is a the beginning of b with one letter wrong, missing, added or swapped
  let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i);
  return y.startsWith(x.slice(1)) || y.slice(1).startsWith(x) || y.slice(1).startsWith(x.slice(1)) || x.length > 1 && y[0] === x[1] && y[1] === x[0] && y.slice(2).startsWith(x.slice(2));
};
const seen = new Map(), parts = n => { let p = seen.get(n); if (!p) { const f = fold(n), w = words(f), s = w.map(sound); seen.set(n, p = { f, w, s, one: s.join('') }); } return p; };
// Returns what scores a name: 0 begins with the words, .4 with a longer one, 1 a word of it does, 2 somewhere inside, 3 every word in any order, 4 sounds like it, 5 one letter off; -1 no match. loose: also 5.
export function matcher(text, loose) {
  const q = fold(text.trim()), qw = words(q), qs = qw.map(sound).filter(Boolean), one = qs.join('');
  return n => {
    const { f, w, s, one: all } = parts(n); let i = f.indexOf(q); if (i === 0) return f.length === q.length || /[\s\-',(/]/.test(f[q.length]) ? 0 : .4; while (i > 0 && !/[\s\-'(/]/.test(f[i - 1])) { const k = f.indexOf(q, i + 1); if (k < 0) break; i = k; } if (i > 0 && /[\s\-'(/]/.test(f[i - 1])) return 1;
    if (i > 0 && q.length > 3) return 2; if (!qs.length) return -1;
    if (qw.length > 1 && qw.every(a => w.some(b => b.startsWith(a)))) return 3;
    if (one.length > 2 && (qs.every(a => s.some(b => a.length > 1 ? b.startsWith(a) : b === a)) || one.length > 4 && all.startsWith(one))) return 4;
    return loose && one.length > 3 && qs.every(a => s.some(b => b === a || a.length > 3 && near(a, b) || a.length > 1 && b.startsWith(a))) ? 5 : -1;
  };
}

// The districts, to look for and to tell places with the same name apart. Names and spots from OpenStreetMap: name, lon, lat, Arabic name, and 1 for a town.
export const AREAS = [
  ['Agdal', -6.8543, 33.9983, 'أكدال'], ['Akrach', -6.7953, 33.9688, 'عكراش'], ['Bettana', -6.8108, 34.0313, 'بطانة'], ['Diour Jamaa', -6.8477, 34.0171, 'ديور الجامع'], ['Guich Oudaya', -6.8863, 33.9394, 'كيش الأوداية'],
  ['Hassan', -6.8308, 34.0182, 'حسان'], ['Hay Al Fath', -6.8992, 33.9694, 'حي الفتح'], ['Hay Riad', -6.8694, 33.9585, 'حي الرياض'], ['Layayda', -6.7698, 34.0596, 'لعيايدة'], ['Mabella-Aviation', -6.8228, 33.9918, 'مابيلا-الطيران'],
  ['Madinat Al Irfane', -6.8646, 33.9817, 'مدينة العرفان'], ['Moulay Ismail', -6.7817, 34.0270, 'مولاي إسماعيل'], ['Nahda', -6.8194, 33.9763, 'النهضة'], ['Océan', -6.8478, 34.0225, 'المحيط'], ['OLM-La Pinède', -6.8338, 33.9904, 'أولم'],
  ['Orangers', -6.8430, 34.0148, 'الليمون'], ['Oulad Mtaa', -6.8939, 33.9411, 'أولاد مطاع'], ['Salé El Jadida', -6.7429, 33.9990, 'سلا الجديدة'], ['Souissi', -6.8348, 33.9688, 'السويسي'], ['Wifaq', -6.9330, 33.9251, 'الوفاق'],
  ['Yacoub El Mansour', -6.8811, 33.9895, 'يعقوب المنصور'], ['Youssoufia', -6.8154, 33.9980, 'اليوسفية'], ['Harhoura', -6.9471, 33.9302, 'الهرهورة'],
  ['Salé', -6.8140, 34.0449, 'سلا', 1], ['Témara', -6.9238, 33.9172, 'تمارة', 1], ['Aïn Attig', -6.9679, 33.8899, 'عين عتيق', 1], ['Sidi Bouknadel', -6.7330, 34.1239, 'سيدي بوقنادل', 1],
];
export const areaName = (a, lang) => lang === 'ar' ? a[3] : a[0];
export const areaAt = (x, y) => AREAS.map(a => [Math.hypot((a[1] - x) * 92, (a[2] - y) * 111), a]).sort((a, b) => a[0] - b[0])[0][1];

// University campuses that stand on the map in detail but carry no name there: English, French, Arabic, lon, lat, other names
export const SCHOOLS = [
  ['ENSIAS, computer science school', 'ENSIAS', 'المدرسة الوطنية العليا للمعلوميات وتحليل النظم', -6.8673, 33.9843, "École nationale supérieure d'informatique et d'analyse des systèmes"],
  ['INPT, telecommunications institute', 'INPT', 'المعهد الوطني للبريد والمواصلات', -6.8669, 33.9805, 'Institut national des postes et télécommunications'],
  ['Mohammadia School of Engineers (EMI)', "École Mohammadia d'ingénieurs (EMI)", 'المدرسة المحمدية للمهندسين', -6.8530, 33.9990, 'EMI'],
  ['Faculty of Medicine and Pharmacy', 'Faculté de médecine et de pharmacie', 'كلية الطب والصيدلة', -6.8568, 33.9841, 'FMPR'],
  ['Faculty of Sciences', 'Faculté des sciences', 'كلية العلوم', -6.8385, 34.0078, 'FSR'],
  ['Faculty of Law and Economics, Agdal', 'Faculté des sciences juridiques, économiques et sociales, Agdal', 'كلية العلوم القانونية والاقتصادية والاجتماعية أكدال', -6.8435, 33.9992, 'FSJES Agdal'],
  ['Faculty of Education', "Faculté des sciences de l'éducation", 'كلية علوم التربية', -6.8621, 33.9907, 'FSE'],
  ['Faculty of Dentistry', 'Faculté de médecine dentaire', 'كلية طب الأسنان', -6.8702, 33.9809, 'FMDR'],
];
export const schoolName = (s, lang) => s[lang === 'ar' ? 2 : lang === 'fr' ? 1 : 0];
