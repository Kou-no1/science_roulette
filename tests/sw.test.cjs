"use strict";
const fs=require("node:fs"),path=require("node:path");
async function testSW(source,knownFiles,URLImpl){
 const SCOPE="https://example.github.io/science_roulette/",prefix="manabitane-science-roulette:"+SCOPE+":",cacheName=prefix+"2.3.1";
 let n=0;function ok(v,msg){if(!v)throw Error(msg);n++;}
 function harness(fail=false){
  let records=new Map(),handlers={},network=0;
  const caches={open:async name=>{if(!records.has(name))records.set(name,new Map());const store=records.get(name);return {addAll:async reqs=>{for(const r of reqs){if(!knownFiles.includes(r.url.slice(SCOPE.length)))throw Error("missing asset "+r.url);store.set(r.url,{cached:r.url});}if(fail)throw Error("install failure");},match:async k=>store.get(typeof k==="string"?k:k.url)}},keys:async()=>[...records.keys()],delete:async k=>records.delete(k)};
  records.set(prefix+"2.2.0",new Map());records.set("unrelated-app",new Map());
  class Request{constructor(url,opts={}){this.url=typeof url==="string"?url:url.url;Object.assign(this,{method:"GET",mode:"same-origin"},opts);}}
  const self={registration:{scope:SCOPE},addEventListener:(type,fn)=>handlers[type]=fn};
  new Function("self","caches","Request","fetch","URL",source)(self,caches,Request,async req=>{network++;return {network:req.url}},URLImpl);
  async function lifecycle(type){let promise;handlers[type]({waitUntil:p=>promise=p});return promise;}
  async function request(url,opts={}){let promise;handlers.fetch({request:new Request(url,opts),respondWith:p=>promise=p});return promise?await promise:null;}
  return {records,lifecycle,request,get network(){return network;}};
 }
 const h=harness();await h.lifecycle("install");ok(h.records.has(cacheName),"install new cache");ok(h.records.get(cacheName).size===16,"all 16 assets");
 ok(h.records.has(prefix+"2.2.0"),"old version untouched before activation");ok(h.records.has("unrelated-app"),"other cache untouched");
 await h.lifecycle("activate");ok(!h.records.has(prefix+"2.2.0"),"remove prior own cache");ok(h.records.has("unrelated-app"),"unrelated cache retained");
 ok((await h.request(SCOPE,{mode:"navigate"})).cached===SCOPE+"index.html","root navigation");ok((await h.request(SCOPE+"index.html?from=portal",{mode:"navigate"})).cached===SCOPE+"index.html","query navigation");
 ok((await h.request(SCOPE+"flexible.html",{mode:"navigate"})).cached===SCOPE+"flexible.html","flexible navigation");ok((await h.request(SCOPE+"guide.html",{mode:"navigate"})).cached===SCOPE+"guide.html","guide navigation");
 ok((await h.request(SCOPE+"effects.js")).cached===SCOPE+"effects.js","cached script");ok(h.network===0,"offline cache hits");
 ok(await h.request("https://example.github.io/another-app/index.html",{mode:"navigate"})===null,"ignore other app");ok(await h.request("https://external.example/file")===null,"ignore cross origin");ok(await h.request(SCOPE+"foo.html",{mode:"navigate"})===null,"ignore unknown route");ok(await h.request(SCOPE+"index.html",{method:"POST"})===null,"ignore nonGET");ok(await h.request(SCOPE+"effects.js?version=next")===null,"do not serve stale versioned script");
 h.records.get(cacheName).delete(SCOPE+"effects.js");ok((await h.request(SCOPE+"effects.js")).network===SCOPE+"effects.js","cache miss network fallback");
 const bad=harness(true);let rejected=false;try{await bad.lifecycle("install");}catch{rejected=true;}ok(rejected&&!bad.records.has(cacheName),"failed install removes only candidate");ok(bad.records.has(prefix+"2.2.0")&&bad.records.has("unrelated-app"),"failed install retains old caches");
 ok(!/self\.skipWaiting\s*\(|self\.clients\.claim\s*\(/.test(source),"no forced switch");return n;
}
const root=path.join(__dirname,"..");
testSW(fs.readFileSync(path.join(root,"sw.js"),"utf8"),fs.readdirSync(root),URL).then(n=>console.log("PASS: "+n+" assertions")).catch(e=>{console.error(e);process.exitCode=1;});
