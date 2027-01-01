// Names inside the zoo, shown only from close by. Places of the animals: OpenStreetMap.
import { state } from './scene.js';
import { toLocal, ground } from './geo.js';
import { PLACES } from './i18n.js';
const T = ['Rabat Zoo', 'Zoo de Rabat', 'حديقة الحيوانات بالرباط'], K = Math.cos(33.9535 * Math.PI / 180) * 111320;
// main.js adds them to the landmarks once the map stands
export const MARKS = []; for (const [id, x, n, en, fr, ar] of [
  ['lions', -296, -54, 'Atlas lions', "Lions de l'Atlas", 'أسود الأطلس'], ['elephants', -152, -232, 'Elephants', 'Éléphants', 'الفيلة'], ['giraffes', -262, -150, 'Giraffes', 'Girafes', 'الزرافات'], ['hippos', 50, -99, 'Hippos', 'Hippopotames', 'فرس النهر'], ['rhinos', -188, 53, 'Rhinos', 'Rhinocéros', 'وحيد القرن'],
  ['zebras', -170, -50, 'Zebras, Watusi cattle and oryx', 'Zèbres, watussis et oryx', 'الحمار الوحشي والمها'], ['flamingos', 100, -19, 'Flamingos', 'Flamants roses', 'النحام الوردي'], ['crocs', 31, -116, 'Crocodiles', 'Crocodiles', 'التماسيح'], ['ostriches', -62, 58, 'Ostriches', 'Autruches', 'النعام'],
  ['addax', -42, 140, 'Addax', 'Addax', 'المهاة المعقوفة (أبو عدس)'], ['oryx', -141, 112, 'Scimitar-horned oryx', 'Oryx algazelles', 'المها الأفريقي'], ['cheetahs', -90, 152, 'Cheetahs', 'Guépards', 'الفهود'], ['baboons', -50, 8, 'Baboons', 'Babouins', 'قردة البابون'], ['macaques', 24, 150, 'Barbary macaques', 'Singes magots', 'قردة المكاك البربري'],
  ['aoudads', 81, 102, 'Barbary sheep', 'Mouflons à manchettes', 'الأروي'], ['wilddogs', -54, -52, 'African wild dogs', 'Lycaons', 'الكلاب البرية الأفريقية'], ['chimps', 100, -142, 'Chimpanzees', 'Chimpanzés', 'الشمبانزي'], ['lemurs', -236, -24, 'Ring-tailed lemurs', 'Lémurs catta', 'الليمور حلقي الذيل'], ['lechwe', 10, -38, 'Lechwe antelopes', 'Cobes lechwés', 'ظباء الليشوي'],
  ['buffaloes', 32, -192, 'Buffaloes', 'Buffles', 'الجواميس'], ['vultures', -109, -184, 'Vultures and birds of prey', 'Vautours et rapaces', 'النسور والجوارح'], ['zoofarm', 158, 62, 'Children\u2019s farm', 'Ferme pédagogique', 'المزرعة التعليمية'], ['zoogate', 115, 231, 'Zoo entrance', 'Entrée du zoo', 'مدخل حديقة الحيوانات']]) {
  const at = [-6.8954 + x / K, 33.9535 + n / 110940], [X, Y] = toLocal(...at); MARKS.push({ id, at, x: X, y: Y, gz: ground(...at), h: 5, get quiet() { return !(state.mpp < .55); } }); PLACES[id] = { en: [en, T[0]], fr: [fr, T[1]], ar: [ar, T[2]] };
}
