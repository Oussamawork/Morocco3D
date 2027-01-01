// What search engines and first visitors get: /, /fr and /ar, and the map credit.   node test/search.cjs URL [pictures folder]
const {chromium}=require('playwright');(async()=>{const url=(process.argv[2]||'http://localhost:8080/').replace(/\/$/,''),dir=process.argv[3],b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let bad=0,ok=0;const T=(n,c,x='')=>{c?ok++:bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
const api=await b.newContext(),get=async u=>{const r=await api.request.get(url+u);return [r.status(),r.headers(),await r.text()]};
const PAGES=[['/','en','3D map',1280,720],['/fr','fr','carte 3D',390,780],['/ar','ar','ثلاثية',390,780]];
const [rs,,robots]=await get('/robots.txt'),[ss,,map]=await get('/sitemap.xml');T('robots.txt names the sitemap',rs===200&&/Sitemap: https:\/\/rabat3d\.com\/sitemap\.xml/.test(robots)&&!/Disallow/.test(robots));T('sitemap lists three pages',ss===200&&(map.match(/<loc>/g)||[]).length===3);
await Promise.all(PAGES.map(async([p,l,word,w,h])=>{const [s,hd,html]=await get(p);T(p+' answers and may be listed',s===200&&!/noindex/.test(html+(hd['x-robots-tag']||'')));
T(p+' names itself and the others',html.includes(`rel="canonical" href="https://rabat3d.com${p}"`)&&(html.match(/hreflang=/g)||[]).length===4);T(p+' has its own words before any script runs',html.includes(`<html lang="${l}"`)&&/<title>([^<]*)/.exec(html)[1].includes(word),html.slice(0,300));
const c=await b.newContext({viewport:{width:w,height:h},locale:'en-GB'}),q=await c.newPage(),errs=[];q.on('pageerror',e=>errs.push(e.message));await q.goto(url+p);await q.waitForFunction('window.rabat?.ready',{timeout:75000});await q.waitForTimeout(1200);
const r=await q.evaluate(()=>{const o=document.getElementById('osm'),a=o.getBoundingClientRect(),e=document.elementFromPoint((a.left+a.right)/2,(a.top+a.bottom)/2);return {lang:document.documentElement.lang,title:document.title,top:o===e||o.contains(e),w:a.width,in:a.left>=0&&a.right<=innerWidth&&a.bottom<=innerHeight,href:o.href}});
T(p+' opens in its language',r.lang===l&&r.title.includes(word),r);T(p+' shows the OpenStreetMap credit, uncovered',r.top&&r.in&&r.w>40&&/openstreetmap\.org\/copyright/.test(r.href),r);
if(dir){await q.evaluate(()=>{if(!document.getElementById('esri')){const d=document.createElement('div');d.id='esri';d.dir='ltr';d.textContent='Powered by Esri | Esri, Vantor, Earthstar Geographics, and the GIS User Community';document.body.append(d)}});await q.screenshot({path:`${dir}/search-${l}.png`})}
if(l==='fr'){await q.evaluate("document.querySelector('[data-l=en]').click()");T('a chosen language leaves /fr',new URL(q.url()).pathname==='/'&&await q.evaluate('document.documentElement.lang')==='en',q.url())}
T(p+' no page errors',!errs.length,errs);await c.close()}));
console.log(ok,'passed',bad,'failed');await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1)})
