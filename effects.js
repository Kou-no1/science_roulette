"use strict";
function createEffects(){
 const choices=[{id:"instant",name:"すぐ表示",desc:"授業をすぐ進める"},{id:"roulette",name:"ルーレット",desc:"番号が切り替わってから発表"},{id:"reveal",name:"順番に発表",desc:"1役割ずつ・全班なら1班ずつ"}];
 function plan(mode,groups,reduced=false){
  if(!choices.some(x=>x.id===mode)||!Array.isArray(groups)||!groups.length||groups.some(g=>!g.assignments?.length))throw Error("effect");
  if(reduced||mode==="instant")return [];
  if(mode==="roulette"){
   const active=[...new Set(groups[0].assignments.map(a=>a.member))].sort((a,b)=>a-b);
   return Array.from({length:12},(_,i)=>({duration:120,title:"抽選演出",items:[{label:groups.length===1?"候補番号":"最初の班の候補番号",value:active[i%active.length]+"番"}]}));
  }
  if(groups.length===1)return groups[0].assignments.map(a=>({duration:380,title:"役割を発表",items:[{label:a.role.name,value:a.member+"番"}]}));
  return groups.map(g=>({duration:440,title:g.group+"班の役割",items:g.assignments.map(a=>({label:a.role.name,value:a.member+"番"}))}));
 }
 return {choices,plan};
}
const RouletteEffects=createEffects();
if(typeof module==="object"&&module.exports)module.exports=RouletteEffects;else globalThis.RouletteEffects=RouletteEffects;
