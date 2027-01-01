// The front page in French and Arabic, for people who search in those languages: node build/pages.mjs DIST_WEB   (called by build/dist.sh, after preload.mjs)
// /fr and /ar are the same map as /, with their own title, description and first language. English is written in web/index.html itself.
// A new language or page also goes into web/sitemap.xml and into the hreflang lines of web/index.html.
import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2], html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const PAGES = {
  fr: { dir: 'ltr', locale: 'fr_FR', name: 'Rabat Live', title: 'Rabat Live : carte 3D de Rabat et Salé', text: 'Explorez Rabat et Salé en 3D dans votre navigateur : Tour Hassan, Kasbah des Oudayas, Chellah, stades, tramways, trains et avions en direct. Gratuit, sans compte.', intro: "Carte 3D interactive et gratuite de Rabat et Salé, au Maroc : monuments, stades, tramways, trains, avions en direct, météo, visites guidées et itinéraires." },
  ar: { dir: 'rtl', locale: 'ar_MA', name: 'الرباط مباشر', title: 'الرباط مباشر: خريطة ثلاثية الأبعاد للرباط وسلا', text: 'استكشف الرباط وسلا بالأبعاد الثلاثية في متصفحك: صومعة حسان وقصبة الأوداية وشالة والملاعب والترامواي والقطارات والطائرات مباشرة. مجانا وبدون حساب.', intro: 'خريطة تفاعلية مجانية ثلاثية الأبعاد للرباط وسلا بالمغرب: المعالم والملاعب والترامواي والقطارات والطائرات مباشرة والطقس والجولات والمسارات.' },
};
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const [l, p] of Object.entries(PAGES)) {
  let out = html; const put = (from, to) => { if (out.split(from).length !== 2) throw new Error(`pages: not found once in index.html: ${from}`); out = out.replace(from, () => to); };
  const line = (start, end, to) => { const a = out.indexOf(start), b = out.indexOf(end, a + start.length); if (a < 0 || b < 0) throw new Error('pages: no ' + start); put(out.slice(a, b + end.length), start + to + end); };
  put('<html lang="en">', `<html lang="${l}" dir="${p.dir}">`); line('<title>', '</title>', esc(p.title)); line('<meta name="description" content="', '">', esc(p.text)); line('<link rel="canonical" href="', '">', 'https://rabat3d.com/' + l);
  line('<meta property="og:title" content="', '">', esc(p.title)); line('<meta property="og:description" content="', '">', esc(p.text)); line('<meta property="og:url" content="', '">', 'https://rabat3d.com/' + l); line('<meta property="og:locale" content="', '">', p.locale);
  line('<h1 id="brand">', '</h1>', esc(p.name)); line('<p id="intro">', '</p>', esc(p.intro)); fs.writeFileSync(path.join(root, l + '.html'), out);
}
console.log('pages:', Object.keys(PAGES).join(' '));
