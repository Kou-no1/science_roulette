"use strict";
// Increment the cache release for EVERY changed app shell file.
const VERSION="2.3.2";
const SCOPE=new URL(self.registration.scope);
const PREFIX="manabitane-science-roulette:"+SCOPE.href+":";
const CACHE=PREFIX+VERSION;
const ASSETS=["index.html","flexible.html","guide.html","style.css","flexible.css","roulette-core.js","app.js","flexible-core.js","history-core.js","effects.js","flexible.js","pwa.js","projection-fullscreen.js","manifest.webmanifest","favicon.svg","icon-192.png","icon-512.png"];
const allowed=new Map(ASSETS.map(name=>{const url=new URL(name,SCOPE);return [url.pathname,url.href];}));
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await cache.addAll(ASSETS.map(name=>new Request(new URL(name,SCOPE).href,{cache:"reload",credentials:"same-origin"})));}catch(error){await caches.delete(CACHE);throw error;}})());
 // Do not skipWaiting: existing tabs finish using the matching old app shell.
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);})());
 // Do not clients.claim(): no mixed shell on already-open uncontrolled pages.
});
self.addEventListener("fetch",event=>{
 const req=event.request;if(req.method!=="GET")return;
 const url=new URL(req.url);if(url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname))return;
 const path=url.pathname===SCOPE.pathname&&req.mode==="navigate"?new URL("index.html",SCOPE).pathname:url.pathname;
 const canonical=allowed.get(path);if(!canonical)return;
 if(url.search&&req.mode!=="navigate")return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(canonical);return cached||fetch(req);})());
});
