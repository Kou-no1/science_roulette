"use strict";
function createCore(){
 const VERSION=1, MAX_HISTORY=20, GROUPS=Array.from({length:9},(_,i)=>String(i));
 const validOrder=a=>Array.isArray(a)&&a.length===4&&a.every(n=>Number.isInteger(n)&&n>=0&&n<4)&&new Set(a).size===4;
 const freshGroup=()=>({plan:[],cursor:0,history:[]});
 const freshState=()=>({schemaVersion:VERSION,selected:"0",groups:{}});
 function shuffle(a,rng=Math.random){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
 function permutations(a){if(!a.length)return [[]];return a.flatMap((n,i)=>permutations(a.filter((_,j)=>j!==i)).map(rest=>[n,...rest]));}
 const all=permutations([0,1,2,3]);
 function planCycle(previous,rng=Math.random){
   const options=previous?all.filter(p=>p.every((v,i)=>v!==previous[i])):all;
   const base=options[Math.floor(rng()*options.length)];
   return [0,...shuffle([1,2,3],rng)].map(s=>base.map((_,i)=>base[(i+s)%4]));
 }
 function validPlan(p){return Array.isArray(p)&&(p.length===0||(p.length===4&&p.every(validOrder)&&[0,1,2,3].every(i=>new Set(p.map(a=>a[i])).size===4)));}
 function validRecord(r){return r&&["rotation","random"].includes(r.mode)&&validOrder(r.order)&&typeof r.time==="string"&&r.time.length<=32&&Number.isFinite(Date.parse(r.time))&&(r.mode==="random"?r.round===null:Number.isInteger(r.round)&&r.round>=1&&r.round<=4);}
 function validGroup(g){return g&&validPlan(g.plan)&&Number.isInteger(g.cursor)&&g.cursor>=0&&g.cursor<=g.plan.length&&(g.plan.length===0||g.cursor>0)&&Array.isArray(g.history)&&g.history.length<=MAX_HISTORY&&g.history.every(validRecord);}
 function validateState(s){return !!(s&&s.schemaVersion===VERSION&&GROUPS.includes(s.selected)&&s.groups&&typeof s.groups==="object"&&!Array.isArray(s.groups)&&Object.entries(s.groups).every(([k,g])=>GROUPS.includes(k)&&validGroup(g)));}
 function decode(raw){const s=JSON.parse(raw);if(!validateState(s))throw Error("unsupported or invalid backup");return s;}
 function getGroup(s,key=s.selected){return s.groups[key]||freshGroup();}
 function select(s,key){if(!GROUPS.includes(key))throw Error("group");return {...s,selected:key};}
 function resetGroup(s){const groups={...s.groups};delete groups[s.selected];return {...s,groups};}
 function draw(s,mode,rng=Math.random,time=new Date().toISOString()){
  if(!["rotation","random"].includes(mode))throw Error("mode");
  const g=getGroup(s);let {plan,cursor}=g;let order,round=null;
  if(mode==="rotation"){
    if(cursor===plan.length){plan=planCycle(plan.length?plan[plan.length-1]:null,rng);cursor=0;}
    order=plan[cursor].slice();round=++cursor;
  }else order=shuffle([0,1,2,3],rng);
  const record={mode,order,time,round};
  const next={plan,cursor,history:[record,...g.history].slice(0,MAX_HISTORY)};
  return {state:{...s,groups:{...s.groups,[s.selected]:next}},record};
 }
 return {VERSION,MAX_HISTORY,GROUPS,freshState,getGroup,select,resetGroup,draw,decode,validateState,planCycle,validOrder};
}
const RouletteCore=createCore();
if(typeof module==="object"&&module.exports)module.exports=RouletteCore;
else globalThis.RouletteCore=RouletteCore;
