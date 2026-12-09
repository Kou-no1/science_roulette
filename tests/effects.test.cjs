"use strict";
const effects=require("../effects.js");
function testEffects(e){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 const g={group:1,assignments:[{role:{name:"予想発表"},member:1},{role:{name:"考察発表"},member:4},{role:{name:"結果・考察記録"},member:3},{role:{name:"学習リーダー"},member:1}]},before=JSON.stringify(g);
 ok(e.plan("instant",[g]).length===0,"instant");ok(e.plan("reveal",[g],true).length===0,"reduce");ok(e.plan("roulette",[g],true).length===0,"reduce roulette");
 const r=e.plan("roulette",[g]);ok(r.length===12,"roulette frames");ok(r.every(f=>["1番","3番","4番"].includes(f.items[0].value)),"exclude absent numbers");ok(r.every(f=>f.duration===120),"bounded duration");
 const s=e.plan("reveal",[g]);ok(s.length===4,"reveal roles");ok(s.every((f,i)=>f.items[0].value===g.assignments[i].member+"番"&&f.items[0].label===g.assignments[i].role.name),"confirmed outcomes");
 const all=Array.from({length:8},(_,i)=>({...g,group:i+1}));const batch=e.plan("reveal",all);ok(batch.length===8,"eight groups");ok(batch.every((f,i)=>f.title===(i+1)+"班の役割"&&f.items.length===4),"batch outcomes");
 ok(JSON.stringify(g)===before,"no mutation");let fail=false;try{e.plan("bad",[g]);}catch{fail=true}ok(fail,"invalid effect");return n;
}
console.log("PASS: "+testEffects(effects)+" assertions");
