"use strict";
const core=require("../roulette-core.js");
function testSuite(core){
 const checks=[];function assert(v,msg){if(!v)throw Error(msg);checks.push(msg);}
 let seed=1234567;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const time="2026-12-09T01:37:00.000Z";
 let s=core.freshState(),prior=null;
 for(let cycle=0;cycle<100;cycle++){
  const seen=[new Set(),new Set(),new Set(),new Set()];
  for(let round=0;round<4;round++){
   const a=core.draw(s,"rotation",rng,time);s=a.state;
   assert(core.validOrder(a.record.order),"each draw is a permutation");
   assert(a.record.round===round+1,"round counter");
   if(prior)assert(a.record.order.every((v,i)=>v!==prior[i]),"no consecutive rotation repeats");
   a.record.order.forEach((v,i)=>seen[i].add(v));prior=a.record.order;
   s=core.decode(JSON.stringify(s));
  }
  assert(seen.every(x=>x.size===4),"each role reaches every member per cycle");
 }
 assert(core.getGroup(s).history.length===20,"bounded history");
 const prev=core.getGroup(s).cursor;
 const random=core.draw(s,"random",rng,time);assert(core.getGroup(random.state).cursor===prev,"random does not advance rotation");
 assert(core.validOrder(random.record.order),"random permutation");
 let other=core.select(random.state,"2");assert(core.getGroup(other).history.length===0,"separate groups");
 other=core.draw(other,"rotation",rng,time).state;
 assert(core.getGroup(other,"0").history.length===20,"original group retained");
 other=core.resetGroup(other);assert(core.getGroup(other).history.length===0&&core.getGroup(other,"0").history.length===20,"reset only selected group");
 for(const invalid of ["{",JSON.stringify({schemaVersion:2,groups:{},selected:"0"}),JSON.stringify({...s,selected:"9"}),JSON.stringify({...s,groups:{"0":{plan:[[0,0,1,2]],cursor:1,history:[]}}}),JSON.stringify({...s,groups:{"0":{plan:[],cursor:0,history:[{mode:"random",order:[0,1,2,3],time:"bad",round:null}]}}})]){
  let rejected=false;try{core.decode(invalid);}catch{rejected=true;}assert(rejected,"invalid backup rejected");
 }
 return checks.length;
}
console.log("PASS: "+testSuite(core)+" assertions");
