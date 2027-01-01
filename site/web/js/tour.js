// The guided tours: a flight from stop to stop with a short text, which the device can also read aloud. Fetched only when a tour starts.
// Every fact has its source beside it (src, checked December 2026). A new stop needs one too.
import { PLACES, SCENES, tx, getLang } from './i18n.js';
import { sunTimes, dayStart, sun } from './geo.js';
import { net } from './packs.js';
import { narrow, small as tight } from './layout.js';
const $ = id => document.getElementById(id), wiki = p => 'https://en.wikipedia.org/wiki/' + p, fr = p => 'https://fr.wikipedia.org/wiki/' + p;
// p: place, at/z/pitch/b: camera, src: sources of the text
const STOPS = {
  old: [
    { p: 'hassan', at: [-6.8226, 34.0239], z: 17.3, pitch: 62, b: 118, src: [wiki('Hassan_Tower')],
      en: 'In 1191 the caliph Yaqub al-Mansur began a huge mosque here. When he died in 1199, work stopped. This minaret stayed at 44 metres, among hundreds of columns. Inside there are ramps instead of stairs.',
      fr: "En 1191, le calife Yacoub al-Mansour lance ici une immense mosquée. À sa mort, en 1199, le chantier s'arrête. Le minaret en reste à 44 mètres, parmi des centaines de colonnes. À l'intérieur, on monte par des rampes et non par un escalier.",
      ar: 'بدأ الخليفة يعقوب المنصور هنا بناء مسجد ضخم سنة 1191. وبعد وفاته سنة 1199 توقفت الأشغال، فبقيت المئذنة بعلو 44 مترا بين مئات الأعمدة. وفي داخلها ممرات مائلة بدل الدرج.' },
    { p: 'mausoleum', at: [-6.8215, 34.0228], z: 18, pitch: 58, b: 150, src: [wiki('Mausoleum_of_Mohammed_V')],
      en: 'Across the square lies King Mohammed V, with his sons King Hassan II and Prince Abdallah. The mausoleum was built from 1961 to 1971. Its architect, Vo Toan, joined traditional forms with modern materials.',
      fr: "De l'autre côté de l'esplanade reposent le roi Mohammed V et ses fils, le roi Hassan II et le prince Abdallah. Le mausolée a été construit de 1961 à 1971. Son architecte, Vo Toan, a uni formes traditionnelles et matériaux modernes.",
      ar: 'في الجهة الأخرى من الساحة يرقد الملك محمد الخامس وابناه الملك الحسن الثاني والأمير عبد الله. بني الضريح بين 1961 و1971، وجمع مهندسه فو توان بين الأشكال التقليدية والمواد الحديثة.' },
    { p: 'babelhad', at: [-6.8400, 34.0221], z: 17.6, pitch: 60, b: 60, src: [fr('Enceintes_et_fortifications_de_Rabat'), wiki('Andalusian_wall_of_Rabat')],
      en: 'Bab El Had is a gate in the Almohad city wall and leads into the medina. From near here, a second wall runs east for 1.4 kilometres. It dates from the early 17th century, when refugees from Spain settled behind it.',
      fr: "Bab El Had s'ouvre dans la muraille almohade et mène à la médina. Près d'ici commence une seconde muraille, longue de 1,4 kilomètre vers l'est. Elle date du début du XVIIe siècle, quand des réfugiés venus d'Espagne s'installèrent derrière elle.",
      ar: 'باب الأحد من أبواب السور الموحدي ويؤدي إلى المدينة العتيقة. وبالقرب منه يبدأ سور ثان يمتد شرقا على 1.4 كيلومتر. يعود إلى بداية القرن السابع عشر، حين استقر خلفه لاجئون قادمون من إسبانيا.' },
    { p: 'consuls', at: [-6.8347, 34.0282], z: 17.7, pitch: 58, b: 5, src: [fr('Rue_des_Consuls'), 'https://dk.com/blogs/general/everything-you-need-to-see-in-rabat-the-2026-world-book-capital'],
      en: 'Until 1912, foreign consuls lived on this street, and it still carries their name. Today it is known for crafts: leather, wood, jewellery and the Rbati carpet.',
      fr: "Jusqu'en 1912, les consuls étrangers habitaient cette rue, qui porte encore leur nom. Elle est aujourd'hui connue pour son artisanat : cuir, bois, bijoux et tapis rbati.",
      ar: 'حتى سنة 1912 كان القناصل الأجانب يسكنون هذه الزنقة التي ما زالت تحمل اسمهم. وتشتهر اليوم بالصناعة التقليدية: الجلد والخشب والحلي والزربية الرباطية.' },
    { p: 'baboudaia', at: [-6.8366, 34.0310], z: 18.2, pitch: 60, b: 308, src: [wiki('Bab_Oudaya')],
      en: 'The great gate of the kasbah dates from 1195 to 1199. It stood inside the city walls already, so it was made to impress rather than to defend.',
      fr: "La grande porte de la kasbah date des années 1195 à 1199. Déjà située à l'intérieur des murailles de la ville, elle servait plus à impressionner qu'à défendre.",
      ar: 'يعود الباب الكبير للقصبة إلى ما بين 1195 و1199. وكان قائما داخل أسوار المدينة، لذلك كان غرضه الأبهة أكثر من الدفاع.' },
    { p: 'udayas', at: [-6.8359, 34.0316], z: 17.2, pitch: 60, b: 20, src: [wiki('Kasbah_of_the_Udayas')],
      en: 'Inside are lanes in blue and white, and a mosque founded in 1150. After 1609, refugees from Spain made the river mouth their own small state, the Republic of Salé. The Andalusian Garden is younger: it was laid out from 1915 to 1918.',
      fr: "À l'intérieur, des ruelles bleues et blanches et une mosquée fondée en 1150. Après 1609, des réfugiés venus d'Espagne firent de l'embouchure un petit État, la république de Salé. Le jardin andalou est plus récent : il a été créé de 1915 à 1918.",
      ar: 'في الداخل أزقة زرقاء وبيضاء ومسجد أسس سنة 1150. وبعد 1609 أقام لاجئون من إسبانيا عند المصب دولة صغيرة هي جمهورية سلا. أما الحديقة الأندلسية فأحدث، إذ أنشئت بين 1915 و1918.' },
    { p: 'chellah', at: [-6.8224, 34.0068], z: 17.3, pitch: 56, b: 82, src: [wiki('Chellah'), 'https://telquel.ma/instant-t/2024/05/21/rabat-le-chellah-rouvre-apres-trois-ans-de-travaux_1873230/'],
      en: 'First came the Roman town of Sala Colonia. From 1284 the Marinid sultans buried their dead here, and the gate was finished in 1339. Storks nest on the ruined minaret. After three years of works, Chellah reopened in 2024.',
      fr: "Ici se trouvait d'abord la ville romaine de Sala Colonia. À partir de 1284, les sultans mérinides y enterrèrent leurs morts ; la porte fut achevée en 1339. Des cigognes nichent sur le minaret en ruine. Après trois ans de travaux, le Chellah a rouvert en 2024.",
      ar: 'كانت هنا أولا مدينة سلا كولونيا الرومانية. ومنذ 1284 دفن فيها المرينيون موتاهم، واكتمل الباب سنة 1339. وتعشش اللقالق فوق المئذنة المتهدمة. وبعد ثلاث سنوات من الأشغال أعيد فتح شالة سنة 2024.' },
  ],
  new: [
    { p: 'tower', at: [-6.8052, 34.0195], z: 16.1, pitch: 68, b: 70, src: [wiki('Mohammed_VI_Tower')],
      en: 'The Mohammed VI Tower rises 250 metres above the river, with 55 floors. It was inaugurated on 13 April 2026. The architects are Rafael de La-Hoz from Spain and Hakim Benjelloun from Morocco.',
      fr: "La tour Mohammed VI s'élève à 250 mètres au-dessus du fleuve et compte 55 étages. Elle a été inaugurée le 13 avril 2026. Ses architectes sont l'Espagnol Rafael de La-Hoz et le Marocain Hakim Benjelloun.",
      ar: 'يرتفع برج محمد السادس 250 مترا فوق النهر ويضم 55 طابقا. دشن في 13 أبريل 2026. صممه المهندس الإسباني رافاييل دي لا هوز والمهندس المغربي حكيم بنجلون.' },
    { p: 'theatre', at: [-6.8150, 34.0254], z: 17.4, pitch: 62, b: 200, src: [wiki('Royal_Theatre_of_Rabat')],
      en: 'Zaha Hadid designed this theatre, with curves inspired by the winding river. It opened to the public on 22 April 2026 and is now also called the Royal Theatre. The main hall has 1,821 seats, and about 7,000 people fit in the open-air theatre.',
      fr: "Zaha Hadid a dessiné ce théâtre, dont les courbes s'inspirent des méandres du fleuve. Ouvert au public le 22 avril 2026, il s'appelle aussi désormais Théâtre royal. La grande salle compte 1 821 places et le théâtre en plein air environ 7 000.",
      ar: 'صممت زها حديد هذا المسرح بمنحنيات مستوحاة من تعرجات النهر. فتح للجمهور في 22 أبريل 2026، ويسمى الآن أيضا المسرح الملكي. تضم القاعة الكبرى 1821 مقعدا، ويتسع مسرح الهواء الطلق لنحو 7000 شخص.' },
    { p: 'stadium', at: [-6.8891, 33.9599], z: 16.4, pitch: 60, b: 30, src: [wiki('Prince_Moulay_Abdellah_Stadium'), wiki('2025_Africa_Cup_of_Nations_final')],
      en: 'The old stadium was demolished in 2023, and this one opened in September 2025. It has nearly 70,000 seats. The final of the Africa Cup of Nations was played here on 18 January 2026, and it is planned as a venue for the 2030 World Cup.',
      fr: "L'ancien stade a été démoli en 2023 et celui-ci a ouvert en septembre 2025. Il compte près de 70 000 places. La finale de la Coupe d'Afrique des nations s'y est jouée le 18 janvier 2026, et il est prévu pour la Coupe du monde 2030.",
      ar: 'هدم الملعب القديم سنة 2023 وافتتح هذا الملعب في شتنبر 2025. يضم نحو 70 ألف مقعد. احتضن نهائي كأس أمم إفريقيا في 18 يناير 2026، وهو مقرر لاحتضان مباريات من كأس العالم 2030.' },
    { p: 'pontm6', at: [-6.7597, 33.9390], z: 15.8, pitch: 70, b: 330, src: [wiki('Mohammed_VI_Bridge')],
      en: 'This bridge carries the motorway around Rabat, over the Bouregreg valley. It opened in July 2016 and is about 950 metres long. Its two arched towers, almost 200 metres high, stand for the new gates of Rabat and Salé.',
      fr: "Ce pont porte l'autoroute de contournement de Rabat au-dessus de la vallée du Bouregreg. Ouvert en juillet 2016, il mesure environ 950 mètres. Ses deux tours en arc, hautes de près de 200 mètres, symbolisent les nouvelles portes de Rabat et de Salé.",
      ar: 'يحمل هذا الجسر الطريق السيار المداري للرباط فوق وادي أبي رقراق. افتتح في يوليوز 2016 ويبلغ طوله نحو 950 مترا. ويرمز برجاه المقوسان، بعلو يقارب 200 متر، إلى البابين الجديدين للرباط وسلا.' },
  ],
};
const T = {
  en: { of: 'Stop {i} of {n}', prev: 'Previous stop', next: 'Next stop', play: 'Continue', pause: 'Pause', hear: 'Read aloud', quiet: 'Stop reading', close: 'End the tour', way: 'How to get there', src: 'Source', srcs: 'Sources', wait: 'Loading this place', end: 'That was the last stop.', again: 'Start again' },
  fr: { of: 'Étape {i} sur {n}', prev: 'Étape précédente', next: 'Étape suivante', play: 'Continuer', pause: 'Pause', hear: 'Lire à voix haute', quiet: 'Arrêter la lecture', close: 'Terminer la visite', way: "Comment s'y rendre", src: 'Source', srcs: 'Sources', wait: 'Chargement du lieu', end: "C'était la dernière étape.", again: 'Recommencer' },
  ar: { of: 'المحطة {i} من {n}', prev: 'المحطة السابقة', next: 'المحطة التالية', play: 'متابعة', pause: 'إيقاف مؤقت', hear: 'اقرأ بصوت عال', quiet: 'أوقف القراءة', close: 'إنهاء الجولة', way: 'كيف أصل إلى هنا', src: 'المصدر', srcs: 'المصادر', wait: 'جار تحميل المكان', end: 'كانت هذه المحطة الأخيرة.', again: 'ابدأ من جديد' },
};
const w = (k, o) => { let s = T[getLang()][k]; for (const [a, b] of Object.entries(o || {})) s = s.replace(`{${a}}`, b); return s; };
const ICON = { prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', hear: '<path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>', quiet: '<path d="M4 10v4h4l5 4V6L8 10zM17 9.500l5 5M22 9.500l-5 5"/>' };
let a, box, id = null, i = 0, step = 0, playing = false, shown = false, ended = false, aloud = false, timer = 0, moved = false, held = -1e9;
export const grabbed = () => !!id && performance.now() - held < 700;   // this tap only paused the tour
export const where = () => id ? `${id}.${i + 1}` : null;

function init(app) {
  a = app; box = document.createElement('section'); box.id = 'tour'; box.hidden = true; box.setAttribute('aria-live', 'polite'); document.body.append(box); a.watch(box);
  for (const e of ['mousedown', 'touchstart', 'wheel']) a.map.on(e, () => { if (id && playing) { pause(); held = performance.now(); } });       // a visitor who looks around is not pulled away
  document.addEventListener('visibilitychange', () => { if (id && document.hidden) pause(); }); if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => { if (id) draw(); });
}
export function open(app, tour, n = 1) {
  if (!a) init(app); if (!Object.hasOwn(STOPS, tour)) return; if (!id) moved = false; id = tour; i = Math.min(STOPS[id].length, Math.max(1, n)) - 1;
  if (sun(a.now()).alt < 5) { const d = dayStart(a.now()), s = sunTimes(d); a.setTime((s.rise + s.set) / 2 - 90 * 6e4); moved = true; }   // the places are seen by daylight; ending the tour goes back to now
  go(); a.lead(box.querySelector('h2'));
}
export function close() { if (!id) return; step++; clearTimeout(timer); hush(); id = null; playing = false; box.hidden = true; a.rest(); a.spin(0); if (moved) { moved = false; a.goLive(); } }
export function text() { if (id) { hush(); draw(); if (playing && shown) dwell(step); } }   // the language changed

const S = () => STOPS[id][i], words = () => S()[getLang()] || S().en, wait = ms => new Promise(r => setTimeout(r, ms));
async function go(k = i, run = true) {
  const me = ++step; clearTimeout(timer); hush(); i = k; shown = false; ended = false; playing = run; draw();
  const s = S(), small = narrow(), side = small ? 0 : (box.offsetWidth + 14) / 2 * (document.dir === 'rtl' ? 1 : -1), top = small ? 110 : 60, low = small ? box.getBoundingClientRect().top || innerHeight * .55 : $('time').getBoundingClientRect().top;
  a.stop(); const land = new Promise(r => { a.map.once('moveend', r); setTimeout(r, 9000); });
  a.map.flyTo({ center: s.at, offset: [side, (top + low) / 2 + (low - top) * .08 - innerHeight / 2], zoom: s.z - (tight() ? .6 : 0), pitch: s.pitch, bearing: s.b, duration: a.calm ? 0 : 4500, curve: 1.2, essential: true });
  await land; if (me !== step) return;                                 // stopped, skipped or paused on the way
  for (let t = performance.now() + 12000, still = 0; performance.now() < t && still < 3;) { await wait(250); if (me !== step) return; still = net.pending || !a.map.areTilesLoaded() ? 0 : still + 1; }   // tell about a place once it is there
  shown = true; draw(); if (playing) { a.spin(.012); dwell(me); }
}
function dwell(me) {
  clearTimeout(timer); const on = () => { if (me !== step || !playing) return; if (i + 1 < STOPS[id].length) go(i + 1); else { playing = false; ended = true; a.spin(0); draw(); } }, read = words().split(/\s+/).length / 2.4 * 1000 + 3500;
  if (aloud && voice()) speak(() => { timer = setTimeout(on, 1500); }, read * 2.5); else timer = setTimeout(on, read);
}
export const rest = () => { if (id && playing) pause(); };             // the visitor looks around with the dial or the keys
function pause() { playing = false; clearTimeout(timer); hush(); a.spin(0); a.map.stop(); if (!shown) { step++; shown = true; } draw(); }
function resume() { if (ended) return go(0); playing = true; if (!shown) return draw(); step++; draw(); a.spin(.012); dwell(step); }

// Reading aloud uses only voices that are on the device, so that nothing is sent to a speech service.
const voice = () => 'speechSynthesis' in window ? speechSynthesis.getVoices().find(v => v.localService && v.lang.toLowerCase().startsWith(getLang())) : null;
let turn = 0;
function hush() { turn++; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
function speak(done, most) {
  hush(); const me = turn, u = new SpeechSynthesisUtterance(`${tx(PLACES[S().p])[0]}. ${words()}`), v = voice(), end = () => { if (me === turn) { turn++; done(); } };
  u.voice = v; u.lang = v.lang; u.rate = .95; u.onend = end; u.onerror = end; speechSynthesis.speak(u); setTimeout(end, most);   // some browsers forget to say that they are done
}
function draw() {
  if (!id) return; const n = STOPS[id].length, s = S(), at = document.activeElement, old = box.contains(at) ? at.dataset.a || 'h2' : null, rtl = document.dir === 'rtl', b = (k, l, icon = k, off) => `<button data-a="${k}" aria-label="${l}" title="${l}"${off ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[icon]}</svg></button>`;
  box.hidden = false; box.innerHTML = `<button class="x" data-a="close" aria-label="${w('close')}" title="${w('close')}">×</button><p class="t-n">${tx(SCENES['tour' + id])[0]} · ${w('of', { i: i + 1, n })}</p><h2 tabindex="-1">${tx(PLACES[s.p])[0]}</h2>`
    + (shown ? '' : `<p class="t-w">${w('wait')}</p>`) + `<div${shown ? '' : ' class="t-h"'}><p>${words()}</p><p class="t-s">${w(s.src.length > 1 ? 'srcs' : 'src')}: ${s.src.map(u => `<a href="${u}" target="_blank" rel="noopener">${/wikipedia/.test(u) ? 'Wikipedia' : new URL(u).hostname.replace('www.', '')}</a>`).join(', ')}</p></div>` + (ended ? `<p class="t-e">${w('end')}</p>` : '')
    + `<div class="t-c">${b('prev', w('prev'), rtl ? 'next' : 'prev', !i)}${b('play', w(playing ? 'pause' : ended ? 'again' : 'play'), playing ? 'pause' : 'play')}${b('next', w('next'), rtl ? 'prev' : 'next', i === n - 1)}${voice() ? b('hear', w(aloud ? 'quiet' : 'hear'), aloud ? 'quiet' : 'hear') : ''}<button class="t-g" data-a="way">${w('way')}</button></div>`;
  const act = { close, prev: () => go(i - 1, playing), next: () => go(i + 1, playing), play: () => playing ? pause() : resume(), hear: () => { aloud = !aloud; hush(); if (aloud && shown && !playing) { speak(() => {}, 9e4); } else if (playing && shown) dwell(step); draw(); }, way: () => { const p = s.p; close(); a.route(p); } };
  for (const e of box.querySelectorAll('[data-a]')) e.onclick = act[e.dataset.a]; if (old) (box.querySelector(`[data-a="${old}"]:not([disabled])`) || box.querySelector('h2')).focus({ preventScroll: true });
}
