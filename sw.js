/* Abre sem internet. Online, busca sempre a versão mais nova do guia. */
const CACHE="platinas-app-v2",IMG="platinas-img-v1",FONTS="platinas-fontes-v1",MAPA="platinas-mapa-v1";
const FILES=["./","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-180.png"];
/* miniaturas dos jogos: os nomes têm que ser os mesmos do índice IM.f do index.html */
const MINIS=["img/er-mini-69ccb6a9.bin", "img/ds-mini-e350541a.bin", "img/ds2-mini-20bc80f0.bin", "img/sk-mini-e5fcd34f.bin", "img/bb-mini-57ed07b3.bin", "img/ds3-mini-7bf4237b.bin","img/lop-mini-6b8d050b.bin","img/gow-mini-ea2f08f3.bin","img/gor-mini-a52b20c1.bin"];
const ARTES=["img/art-sekiro.png","img/art-ds2.png","img/art-bloodborne-2.png","img/art-ds3.png","img/art-lop-3.png","img/art-gow.png","img/art-gor.png"];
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
async function imagens(){
 const c=await caches.open(IMG);
 await Promise.allSettled([...ARTES,...MINIS].map(async u=>{if(!await c.match(u))await c.add(u)}));
}
addEventListener("install",e=>{
 skipWaiting();
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>Promise.all([fonts().catch(()=>{}),imagens().catch(()=>{})])));
});
addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("platinas-")&&k!==CACHE&&k!==FONTS&&k!==IMG&&k!==MAPA).map(k=>caches.delete(k)))).then(()=>clients.claim())));

async function page(e){
 const req=e.request;
 const c=await caches.open(CACHE);
 const net=fetch(req,{cache:"no-cache"}).then(async r=>{if(r.ok&&!r.redirected)await c.put("./",r.clone());return r});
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
 if(r.mode==="navigate")e.respondWith(page(e));
 else if(FONT.test(r.url))e.respondWith(asset(r,FONTS));
 else if(r.url.startsWith(registration.scope+"img/"))e.respondWith(asset(r,IMG));
 /* mapa: blocos já vistos ficam guardados para usar sem internet */
 else if(r.url.startsWith(registration.scope+"mapa/")||r.url.startsWith(registration.scope+"vendor/"))e.respondWith(asset(r,MAPA));
 else if(r.url.startsWith(registration.scope))e.respondWith(asset(r,CACHE));
});
