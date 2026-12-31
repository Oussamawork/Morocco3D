// Names round Prince Moulay Abdellah Stadium. All but the Olympic stadium stay hidden until one is close.
import { NAMED } from './monuments.js';
import { PLACES } from './i18n.js';
import { state } from './scene.js';
const close = (id, at, h) => ({ id, at, h, get quiet() { return !(state.mpp < 1.3); } });
NAMED.push({ id: 'olympic', at: [-6.89117, 33.95711], h: 24 }, close('sporthall', [-6.88706, 33.9623], 16), close('sportpool', [-6.8862, 33.96331], 8), close('gatenorth', [-6.88814, 33.96185], 7), close('gateeast', [-6.88712, 33.96056], 7), close('bridgeeast', [-6.88604, 33.95985], 12), close('bridgesouth', [-6.88965, 33.95542], 12));
Object.assign(PLACES, {
  olympic: { en: ['Rabat Olympic Stadium', 'Beside the big stadium, about 21,000 seats'], fr: ['Stade olympique de Rabat', 'À côté du grand stade, environ 21 000 places'], ar: ['الملعب الأولمبي بالرباط', 'بجانب الملعب الكبير، نحو 21000 مقعد'] },
  sporthall: { en: ['Covered sports hall', 'Beside Prince Moulay Abdellah Stadium'], fr: ['Salle couverte', 'À côté du stade Prince Moulay Abdellah'], ar: ['القاعة المغطاة', 'بجانب ملعب الأمير مولاي عبد الله'] },
  sportpool: { en: ['Swimming pool', 'Beside Prince Moulay Abdellah Stadium'], fr: ['Piscine', 'À côté du stade Prince Moulay Abdellah'], ar: ['المسبح', 'بجانب ملعب الأمير مولاي عبد الله'] },
  gatenorth: { en: ['North entrance', 'Turnstiles under the white canopies of the big stadium'], fr: ['Entrée nord', 'Tourniquets sous les auvents blancs du grand stade'], ar: ['المدخل الشمالي', 'بوابات دوارة تحت المظلات البيضاء للملعب الكبير'] },
  gateeast: { en: ['East entrance', 'Turnstiles under the white canopies of the big stadium'], fr: ['Entrée est', 'Tourniquets sous les auvents blancs du grand stade'], ar: ['المدخل الشرقي', 'بوابات دوارة تحت المظلات البيضاء للملعب الكبير'] },
  bridgeeast: { en: ['East footbridge', 'Pedestrian crossing beside the big stadium'], fr: ['Passerelle est', 'Passage piéton à côté du grand stade'], ar: ['جسر الراجلين الشرقي', 'ممر للراجلين بجانب الملعب الكبير'] },
  bridgesouth: { en: ['South footbridge', 'Pedestrian crossing beside the Olympic stadium'], fr: ['Passerelle sud', 'Passage piéton à côté du stade olympique'], ar: ['جسر الراجلين الجنوبي', 'ممر للراجلين بجانب الملعب الأولمبي'] },
});
