/* Abre sem internet. Online, busca sempre a versão mais nova do guia. */
const CACHE="platinas-app-v2",IMG="platinas-img-v1",FONTS="platinas-fontes-v1",MAPA="platinas-mapa-v1";
const FILES=["./","manifest.webmanifest","icons/trofeu-1.svg","icons/taca-2.png","icons/trofeu-192.png","icons/trofeu-180.png"];
/* mapa: a parte leve já vem na instalação. Miniaturas e mapas grandes o index.html baixa depois (guardarTudo) */
const LEVES=["vendor/leaflet/leaflet.css","vendor/leaflet/leaflet.js","mapa/ds/lordran-3.svg","mapa/ds2/drangleic-1.svg","mapa/ds3/lothric-1.svg","mapa/bb/yharnam-1.svg","mapa/sk/ashina-1.svg","mapa/lop/krat-1.svg","mapa/er/blocos.json"];
const ARTES=["img/art-sekiro.png","img/art-ds2.png","img/art-bloodborne-2.png","img/art-ds3.png","img/art-lop-3.png","img/art-gow.png","img/art-gor.png","img/art-hk.png","img/art-ss.png"];
const CSS="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Source+Sans+3:wght@400;600;700&display=swap";
const FONT=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

async function fonts(){
 const c=await caches.open(FONTS),r=await fetch(CSS);if(!r.ok)return;
 const css=await r.clone().text();await c.put(CSS,r);
 /* só o alfabeto latino, que cobre o português */
 const urls=[...css.matchAll(/\/\* latin \*\/[^}]*url\(([^)]+)\)/g)].map(m=>m[1]);
 await Promise.all([...new Set(urls)].map(u=>c.add(u)));
}
/* uma por uma: se uma falhar, as outras ficam guardadas */
async function guarda(nome,l){
 const c=await caches.open(nome);
 await Promise.allSettled(l.map(async u=>{if(!await c.match(u))await c.add(u)}));
}
addEventListener("install",e=>{
 skipWaiting();
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>Promise.all([fonts().catch(()=>{}),guarda(IMG,ARTES).catch(()=>{}),guarda(MAPA,LEVES).catch(()=>{})])));
});
addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("platinas-")&&k!==CACHE&&k!==FONTS&&k!==IMG&&k!==MAPA).map(k=>caches.delete(k)))).then(()=>clients.claim())));

async function page(e){
 const req=e.request;
 const c=await caches.open(CACHE);
 const net=fetch(req,{cache:"no-cache"}).then(async r=>{if(r.ok&&!r.redirected&&(r.headers.get("content-type")||"").startsWith("text/html"))await c.put("./",r.clone());return r});
 e.waitUntil(net.catch(()=>{})); /* termina de guardar a versão nova mesmo se a tela já abriu com a antiga */
 const slow=new Promise(r=>setTimeout(r,3000));
 try{const r=await Promise.race([net,slow]);if(r&&r.ok)return r}catch(x){}
 return await c.match("./")||net;
}
async function asset(req,name){
 const c=await caches.open(name),hit=await c.match(req);if(hit)return hit;
 const r=await fetch(req);if(r.ok)await c.put(req,r.clone());return r;
}
addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 if(r.url.startsWith(registration.scope+"versao.json")||r.url.startsWith(registration.scope+"?atualizar="))return; /* sempre da rede */
 if(r.mode==="navigate"){
  /* só a página do guia; abrir outro arquivo pelo endereço segue normal e não troca a cópia guardada */
  const p=r.url.startsWith(registration.scope)?r.url.slice(registration.scope.length).split(/[?#]/)[0]:"x";
  if(p===""||p==="index.html")e.respondWith(page(e));
 }
 else if(FONT.test(r.url))e.respondWith(asset(r,FONTS));
 else if(r.url.startsWith(registration.scope+"img/"))e.respondWith(asset(r,IMG));
 /* mapa: blocos já vistos ficam guardados para usar sem internet */
 else if(r.url.startsWith(registration.scope+"mapa/")||r.url.startsWith(registration.scope+"vendor/"))e.respondWith(asset(r,MAPA));
 else if(r.url.startsWith(registration.scope))e.respondWith(asset(r,CACHE));
});
