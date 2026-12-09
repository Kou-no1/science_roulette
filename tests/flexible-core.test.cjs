"use strict";
const core=require("../flexible-core.js");
function testSuite(c){
 let n=0;function ok(v,msg){if(!v)throw Error(msg);n++;}
 let seed=32;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const base=c.baseRoles.map(r=>r.name);
 ok(JSON.stringify(base)===JSON.stringify(["予想発表","考察発表","結果・考察記録","学習リーダー"]),"preserve science roles");
 let combinations=0,draws=0;
 for(let size=2;size<=6;size++)for(let mask=0;mask<(1<<size);mask++)for(let extra=0;extra<8;extra++){
  const config={size,absent:Array.from({length:size},(_,i)=>i+1).filter((_,i)=>mask&(1<<i)),extraIds:c.extras.filter((_,i)=>extra&(1<<i)).map(r=>r.id)};
  combinations++;const active=c.members(config),roles=c.roles(config),before=JSON.stringify(config);
  if(active.length<2||active.length>roles.length){ok(!!c.validate(config),"invalid group blocked");let rejected=false;try{c.draw(config,rng);}catch{rejected=true;}ok(rejected,"draw refuses invalid");continue;}
  ok(!c.validate(config),"valid group");
  for(let trial=0;trial<5;trial++){
   const a=c.draw(config,rng);draws++;
   ok(a.length===roles.length,"every role assigned");
   ok(a.slice(0,4).every((x,i)=>x.role.name===base[i]),"four roles unchanged");
   ok(a.every(x=>active.includes(x.member)),"no absentees");
   ok(new Set(a.map(x=>x.member)).size===active.length,"everyone participates");
   const counts=active.map(m=>a.filter(x=>x.member===m).length);
   ok(Math.max(...counts)-Math.min(...counts)<=1,"balanced workload");
   ok(JSON.stringify(config)===before,"configuration not mutated");
  }
 }
 const cfg=c.toggleAbsent(c.resize(c.fresh(),5),5);
 ok(cfg.absent.includes(5),"absence toggled");
 ok(c.resize(cfg,4).absent.length===0,"out of range removed");
 ok(c.toggleAbsent(cfg,5).absent.length===0,"restore member");
 ok(c.toggleExtra(c.toggleExtra(cfg,"equipment"),"equipment").extraIds.length===0,"extra toggled");
 const batch=c.drawBatch(Array.from({length:8},()=>c.fresh()),rng);
 ok(batch.length===8&&batch.every((g,i)=>g.group===i+1&&g.assignments.length===4),"all eight groups");
 let called=false,rejected=false;try{c.drawBatch([c.fresh(),{size:6,absent:[],extraIds:[]}],()=>{called=true;return rng();});}catch{rejected=true;}ok(rejected&&!called,"batch validates all before any draw");
 ok(!c.valid({size:4,absent:[1,1],extraIds:[]}),"duplicate absence blocked");
 ok(!c.valid({size:4,absent:[],extraIds:["prediction"]}),"base role cannot be duplicated");
 return {assertions:n,combinations,draws};
}
console.log(JSON.stringify(testSuite(core)));
