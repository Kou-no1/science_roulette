"use strict";
function createFlexibleCore(){
 const baseRoles=[
  {id:"prediction",name:"予想発表",icon:"💬",desc:"班の予想を代表してクラスに発表する"},
  {id:"discussion",name:"考察発表",icon:"🔭",desc:"班の考察を代表してクラスに発表する"},
  {id:"record",name:"結果・考察記録",icon:"✏️",desc:"実験の結果と考察をワークシートに記録する"},
  {id:"leader",name:"学習リーダー",icon:"⭐",desc:"班の話し合いをリードし、進行を担当する"}
 ];
 const extras=[
  {id:"equipment",name:"器具・準備係",icon:"🧪",desc:"先生の指示に従って器具や材料を準備し、確認する"},
  {id:"tidy",name:"安全・片付け確認係",icon:"🧹",desc:"先生の指示をみんなで確認し、片付けを声かけする"},
  {id:"time",name:"時間・進行確認係",icon:"⏱",desc:"活動の残り時間を確認して班に知らせる"}
 ];
 function fresh(){return {size:4,absent:[],extraIds:[]};}
 function valid(c){return !!(c&&Number.isInteger(c.size)&&c.size>=2&&c.size<=6&&Array.isArray(c.absent)&&new Set(c.absent).size===c.absent.length&&c.absent.every(n=>Number.isInteger(n)&&n>=1&&n<=c.size)&&Array.isArray(c.extraIds)&&new Set(c.extraIds).size===c.extraIds.length&&c.extraIds.every(id=>extras.some(r=>r.id===id)));}
 function members(c){return Array.from({length:c.size},(_,i)=>i+1).filter(n=>!c.absent.includes(n));}
 function roles(c){return [...baseRoles,...extras.filter(r=>c.extraIds.includes(r.id))];}
 function validate(c){if(!valid(c))return "設定が正しくありません。";const n=members(c).length;if(n<2)return "出席者を2人以上にしてください。";if(roles(c).length<n)return "出席者全員に役割を割り当てるため、追加の役割を選んでください。";return "";}
 function resize(c,size){if(!Number.isInteger(size)||size<2||size>6)throw Error("size");return {...c,size,absent:c.absent.filter(n=>n<=size)};}
 function toggleAbsent(c,n){if(!Number.isInteger(n)||n<1||n>c.size)throw Error("number");return {...c,absent:c.absent.includes(n)?c.absent.filter(x=>x!==n):[...c.absent,n].sort((a,b)=>a-b)};}
 function toggleExtra(c,id){if(!extras.some(r=>r.id===id))throw Error("role");return {...c,extraIds:c.extraIds.includes(id)?c.extraIds.filter(x=>x!==id):[...c.extraIds,id]};}
 function shuffle(a,rng){const copy=a.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
 function draw(c,rng=Math.random){
  const error=validate(c);if(error)throw Error(error);
  const m=shuffle(members(c),rng),r=roles(c),order=shuffle(r.map((_,i)=>i),rng),assigned=Array(r.length);
  order.forEach((roleIndex,i)=>{assigned[roleIndex]={role:{...r[roleIndex]},member:m[i%m.length]};});
  return assigned;
 }
 function drawBatch(configs,rng=Math.random){
  if(!Array.isArray(configs)||configs.length<1||configs.length>8)throw Error("groups");
  const errors=configs.map((c,i)=>({group:i+1,error:validate(c)})).filter(x=>x.error);
  if(errors.length)throw Error(errors.map(x=>x.group+"班："+x.error).join(" "));
  return configs.map((c,i)=>({group:i+1,absent:c.absent.slice(),assignments:draw(c,rng)}));
 }
 return {baseRoles,extras,fresh,valid,members,roles,validate,resize,toggleAbsent,toggleExtra,draw,drawBatch};
}
const FlexibleCore=createFlexibleCore();
if(typeof module==="object"&&module.exports)module.exports=FlexibleCore;
else globalThis.FlexibleCore=FlexibleCore;
