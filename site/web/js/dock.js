// The round buttons above the time bar (share, my position) and the short message that belongs to them.
import { getLang } from './i18n.js';
import { narrow } from './layout.js';
const $ = id => document.getElementById(id);
const T = {
  en: { share: 'Share this view', copied: 'Link copied. It opens this same view.', hand: 'Copy this link:', where: 'The map is centred on you, so the link would show where you are.', anyway: 'Share anyway', me: 'Show my position', again: 'Centre on my position', turn: 'Turn the map with me', off: 'Hide my position',
    private: 'Your position is not sent to us.', wait: 'Looking for your position', denied: "Location is blocked for this site. Allow it in your browser's settings, then try again.", none: 'Your position is not available right now. Turn on location on your device, or try again outdoors.', outside: 'You are outside Rabat and Salé, so the map stays here.', rough: 'Your position is rough, within about {n}.', lost: 'No new position for a while. The grey dot is the last one.', turning: 'The map turns with you.', nocompass: 'This device gives no direction. The map still follows you.' },
  fr: { share: 'Partager cette vue', copied: 'Lien copié. Il ouvre cette même vue.', hand: 'Copiez ce lien :', where: "La carte est centrée sur vous : le lien montrerait où vous êtes.", anyway: 'Partager quand même', me: 'Afficher ma position', again: 'Centrer sur ma position', turn: 'Tourner la carte avec moi', off: 'Masquer ma position',
    private: 'Votre position ne nous est pas envoyée.', wait: 'Recherche de votre position', denied: 'La localisation est bloquée pour ce site. Autorisez-la dans les réglages du navigateur, puis réessayez.', none: "Votre position n'est pas disponible pour le moment. Activez la localisation de votre appareil ou réessayez dehors.", outside: 'Vous êtes hors de Rabat et Salé : la carte reste ici.', rough: 'Votre position est approximative, à {n} près environ.', lost: 'Pas de nouvelle position depuis un moment. Le point gris est la dernière.', turning: 'La carte tourne avec vous.', nocompass: "Cet appareil n'indique pas de direction. La carte vous suit quand même." },
  ar: { share: 'شارك هذا المنظر', copied: 'تم نسخ الرابط. يفتح هذا المنظر نفسه.', hand: 'انسخ هذا الرابط:', where: 'الخريطة متمركزة عليك، لذلك سيظهر الرابط مكانك.', anyway: 'شارك على أي حال', me: 'أظهر موقعي', again: 'توسيط الخريطة على موقعي', turn: 'أدر الخريطة معي', off: 'أخف موقعي',
    private: 'لا يرسل موقعك إلينا.', wait: 'جار البحث عن موقعك', denied: 'تحديد الموقع محظور لهذا الموقع الإلكتروني. اسمح به في إعدادات المتصفح ثم حاول مجددا.', none: 'موقعك غير متاح الآن. فعل خدمة الموقع في جهازك أو حاول مجددا في الهواء الطلق.', outside: 'أنت خارج الرباط وسلا، لذلك تبقى الخريطة هنا.', rough: 'موقعك تقريبي، في حدود {n} تقريبا.', lost: 'لا موقع جديد منذ مدة. النقطة الرمادية هي آخر موقع.', turning: 'تدور الخريطة معك.', nocompass: 'لا يعطي هذا الجهاز الاتجاه. تستمر الخريطة في متابعتك.' },
};
export const d = (k, o) => { let s = T[getLang()][k]; for (const [a, b] of Object.entries(o || {})) s = s.replace(`{${a}}`, b); return s; };
let timer;
export function say(text, extra, ms = 6000) {                        // extra: an element shown under the text
  const e = $('say'); clearTimeout(timer); if (!text) { e.hidden = true; return; }
  e.textContent = text; if (extra) e.append(extra); e.hidden = false; if (ms) timer = setTimeout(() => { e.hidden = true; }, ms);
}
export function label(id, text) { const b = $(id); b.title = text; b.setAttribute('aria-label', text); }
export let watch;                                                    // another card that the buttons should stay above
export function startDock() {                                        // on a phone the buttons stay above an open card
  const cards = [$('card')], place = () => { const small = narrow(), y = Math.min($('time').getBoundingClientRect().top, ...small ? cards.filter(e => !e.hidden).map(e => e.getBoundingClientRect().top) : [innerHeight]); $('dock').style.bottom = Math.max(0, innerHeight - y) + 10 + 'px'; };
  const o = new ResizeObserver(place); o.observe($('time')); watch = e => { o.observe(e); new MutationObserver(place).observe(e, { attributes: true, attributeFilter: ['hidden'] }); if (!cards.includes(e)) cards.push(e); }; watch($('card')); addEventListener('resize', place); place();
}
