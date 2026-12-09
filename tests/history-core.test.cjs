"use strict";
const core=require("../history-core.js"),flex=require("../flexible-core.js");
function testHistory(core,flex){
 let n=0;function ok(v,msg){if(!v)throw Error(msg);n++;}
 let s=core.empty();const key="5年1組",other="6年2組";s=core.select(s,key);
 const settings=core.freshSettings();settings.single.absent=[2];settings.scope="single";
 const results=[{group:1,absent:[2],assignments:flex.draw(settings.single,()=>.4)}];
 const before=JSON.stringify(settings);
 s=core.record(s,settings,"物のとけ方",results,"2026-12-09T02:30:00.000Z");
 ok(core.get(s).history.length===1,"record stored");ok(core.get(s).settings.single.absent.length===0,"absence not carried");ok(core.get(s).history[0].settings.single.absent[0]===2,"historical absence preserved");ok(JSON.stringify(settings)===before,"not mutated");
 ok(core.get(s).unit==="物のとけ方","unit preserved");ok(core.validate(s),"valid");
 for(let i=0;i<40;i++)s=core.record(s,settings,i%2?"電流":"物のとけ方",results,"2026-12-09T02:30:00.000Z");
 ok(core.get(s).history.length===30,"bounded history");
 ok(core.get(s).history.filter(r=>r.unit==="電流").length===15,"unit filter");
 const restored=core.decode(JSON.stringify(s));ok(JSON.stringify(restored)===JSON.stringify(s),"round trip");
 let b=core.select(s,other);ok(core.get(b).history.length===0,"class separation");
 b=core.save(b,{...core.freshSettings(),groupCount:8},"てこ");ok(core.get(b).settings.groupCount===8,"class settings saved");ok(core.get(b,key).history.length===30,"previous class unaffected");
 b=core.clear(b);ok(core.get(b,key).history.length===30&&core.get(b).settings.groupCount===8,"clear only history");
 let bad=JSON.parse(JSON.stringify(s));bad.classes[key].history[0].results[0].assignments[0].member=2;ok(!core.validate(bad),"reject absent assignment");
 bad=JSON.parse(JSON.stringify(s));bad.classes[key].history[0].results[0].assignments[0].role.name="改変";ok(!core.validate(bad),"reject altered role");
 bad=JSON.parse(JSON.stringify(s));bad.schemaVersion=9;let failed=false;try{core.decode(JSON.stringify(bad));}catch{failed=true}ok(failed,"future version refused");
 const batch=core.freshSettings();batch.scope="batch";batch.groupCount=8;batch.groups[2].size=5;batch.groups[2].extraIds=["equipment"];
 const rs=flex.drawBatch(batch.groups,()=>.3);
 b=core.record(b,batch,"電気",rs,"2026-12-09T02:30:00.000Z");ok(core.validate(b)&&core.get(b).history[0].results.length===8,"batch history");
 ok(!core.validate({...b,selected:"invalid"}),"invalid class");return n;
}
console.log("PASS: "+testHistory(core,flex)+" assertions");
