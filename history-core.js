"use strict";
function createHistoryCore(flex){
 const KEY="manabitane.science-roulette.flex.v1", LIMIT=30, CLASSES=["未指定",...Array.from({length:4},(_,i)=>i+3).flatMap(g=>[1,2,3,4].map(c=>g+"年"+c+"組"))];
 const empty=()=>({schemaVersion:1,selected:"未指定",classes:{}});
 const clone=x=>JSON.parse(JSON.stringify(x));
 const freshSettings=()=>({scope:"single",single:flex.fresh(),groupCount:4,groups:Array.from({length:8},()=>flex.fresh())});
 const freshClass=()=>({unit:"",settings:freshSettings(),history:[]});
 const unitOk=u=>typeof u==="string"&&u.length<=80&&!/[\u0000-\u001f\u007f]/.test(u);
 const timeOk=t=>typeof t==="string"&&t.length<=32&&Number.isFinite(Date.parse(t));
 function settingsOk(s){return !!(s&&["single","batch"].includes(s.scope)&&flex.valid(s.single)&&Number.isInteger(s.groupCount)&&s.groupCount>=1&&s.groupCount<=8&&Array.isArray(s.groups)&&s.groups.length===8&&s.groups.every(flex.valid));}
 function clearAbsences(s){const clean=c=>({size:c.size,extraIds:c.extraIds.slice(),absent:[]});return {scope:s.scope,single:clean(s.single),groupCount:s.groupCount,groups:s.groups.map(clean)};}
 function resultOk(r){
  if(!r||!["single","batch"].includes(r.scope)||!unitOk(r.unit)||!timeOk(r.time)||!settingsOk(r.settings)||r.scope!==r.settings.scope||!Array.isArray(r.results))return false;
  const cfg=r.scope==="single"?[r.settings.single]:r.settings.groups.slice(0,r.settings.groupCount);
  if(r.results.length!==cfg.length)return false;
  return r.results.every((g,i)=>{
   const c=cfg[i],roles=flex.roles(c),members=flex.members(c);
   if(flex.validate(c)||!g||g.group!==i+1||!Array.isArray(g.absent)||JSON.stringify(g.absent)!==JSON.stringify(c.absent)||!Array.isArray(g.assignments)||g.assignments.length!==roles.length)return false;
   if(!g.assignments.every((a,j)=>a&&a.role&&["id","name","icon","desc"].every(k=>a.role[k]===roles[j][k])&&members.includes(a.member)))return false;
   const counts=members.map(n=>g.assignments.filter(a=>a.member===n).length);
   return Math.min(...counts)>=1&&Math.max(...counts)-Math.min(...counts)<=1;
  });
 }
 function validate(s){return !!(s&&s.schemaVersion===1&&CLASSES.includes(s.selected)&&s.classes&&typeof s.classes==="object"&&!Array.isArray(s.classes)&&Object.entries(s.classes).every(([k,v])=>CLASSES.includes(k)&&v&&unitOk(v.unit)&&settingsOk(v.settings)&&Array.isArray(v.history)&&v.history.length<=LIMIT&&v.history.every(resultOk)));}
 function decode(raw){const s=JSON.parse(raw);if(!validate(s))throw Error("invalid backup");return s;}
 function get(s,key=s.selected){return clone(s.classes[key]||freshClass());}
 function select(s,key){if(!CLASSES.includes(key))throw Error("class");return {...s,selected:key};}
 function save(s,settings,unit){if(!settingsOk(settings)||!unitOk(unit))throw Error("settings");const c=get(s);return {...s,classes:{...s.classes,[s.selected]:{...c,unit,settings:clearAbsences(settings)}}};}
 function record(s,settings,unit,results,time=new Date().toISOString()){
  const r={scope:settings.scope,unit,time,settings:clone(settings),results:clone(results)};
  if(!resultOk(r))throw Error("result");
  const next=save(s,settings,unit),c=get(next);
  return {...next,classes:{...next.classes,[next.selected]:{...c,history:[r,...c.history].slice(0,LIMIT)}}};
 }
 function clear(s){const c=get(s);return {...s,classes:{...s.classes,[s.selected]:{...c,history:[]}}};}
 return {KEY,LIMIT,CLASSES,empty,get,select,save,record,clear,decode,validate,settingsOk,resultOk,clearAbsences,freshSettings};
}
if(typeof module==="object"&&module.exports)module.exports=createHistoryCore(require("./flexible-core.js"));
else globalThis.HistoryCore=createHistoryCore(globalThis.FlexibleCore);
