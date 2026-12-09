"use strict";
const bind=require("../projection-fullscreen.js");
async function testFullscreen(bind){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 function harness(mode="standard"){
  const handlers={},dh={},bh={};
  const doc={fullscreenElement:null,webkitFullscreenElement:null,fullscreenEnabled:mode==="standard",webkitFullscreenEnabled:mode==="webkit",addEventListener:(k,v)=>handlers[k]=v};
  const stage={};
  const button={disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener:(k,v)=>bh[k]=v};
  const label={textContent:""},note={textContent:"",hidden:true};
  const dialog={open:true,querySelector:s=>({"[data-projection-stage]":stage,"[data-fullscreen-toggle]":button,"[data-fullscreen-label]":label,"[data-fullscreen-note]":note})[s],addEventListener:(k,v)=>dh[k]=v};
  if(mode==="standard"){stage.requestFullscreen=async()=>{doc.fullscreenElement=stage;handlers.fullscreenchange()};doc.exitFullscreen=async()=>{doc.fullscreenElement=null;handlers.fullscreenchange()};}
  if(mode==="webkit"){stage.webkitRequestFullscreen=()=>{doc.webkitFullscreenElement=stage;handlers.webkitfullscreenchange()};doc.webkitExitFullscreen=()=>{doc.webkitFullscreenElement=null;handlers.webkitfullscreenchange()};}
  const api=bind(doc,dialog);return {doc,stage,dialog,button,label,note,api,handlers,dh};
 }
 let h=harness();ok(h.label.textContent==="全画面表示","initial");await h.api.toggle();ok(h.doc.fullscreenElement===h.stage&&h.label.textContent==="全画面解除","enter");ok(h.button.attrs["aria-pressed"]==="true","pressed");await h.api.toggle();ok(h.doc.fullscreenElement===null&&h.label.textContent==="全画面表示","exit");
 await h.api.toggle();h.doc.fullscreenElement=null;h.handlers.fullscreenchange();ok(h.label.textContent==="全画面表示","external exit");
 await h.api.toggle();h.dialog.open=false;h.dh.close();await Promise.resolve();ok(h.doc.fullscreenElement===null,"dialog close exits owned");
 h=harness("webkit");await h.api.toggle();ok(h.doc.webkitFullscreenElement===h.stage,"webkit enter");await h.api.toggle();ok(h.doc.webkitFullscreenElement===null,"webkit exit");
 h=harness("none");await h.api.toggle();ok(!h.note.hidden&&h.label.textContent==="全画面表示","unsupported fallback");
 h=harness();h.stage.requestFullscreen=async()=>{throw Error("denied")};await h.api.toggle();ok(!h.note.hidden&&!h.button.disabled&&h.doc.fullscreenElement===null,"denied recovery");
 h=harness();const external={};h.doc.fullscreenElement=external;await h.api.toggle();ok(h.doc.fullscreenElement===external&&!h.note.hidden,"unrelated fullscreen not touched");h.dialog.open=false;h.dh.close();ok(h.doc.fullscreenElement===external,"close not exit unrelated fullscreen");
 return n;
}
testFullscreen(bind).then(n=>console.log("PASS: "+n+" assertions")).catch(e=>{console.error(e);process.exitCode=1;});
