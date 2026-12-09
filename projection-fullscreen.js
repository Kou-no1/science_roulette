"use strict";
function bindFullscreen(doc,dialog){
 const stage=dialog.querySelector("[data-projection-stage]"),button=dialog.querySelector("[data-fullscreen-toggle]"),label=dialog.querySelector("[data-fullscreen-label]"),note=dialog.querySelector("[data-fullscreen-note]");
 if(!stage||!button||!label||!note)return;
 let pending=false;
 const active=()=>doc.fullscreenElement||doc.webkitFullscreenElement||null;
 const standard=()=>typeof stage.requestFullscreen==="function"&&doc.fullscreenEnabled!==false;
 const webkit=()=>typeof stage.webkitRequestFullscreen==="function"&&doc.webkitFullscreenEnabled!==false;
 const supported=()=>standard()||webkit();
 function say(msg){note.textContent=msg;note.hidden=!msg;}
 function sync(){
  const on=active()===stage;
  label.textContent=on?"全画面解除":"全画面表示";
  button.setAttribute("aria-pressed",String(on));
  button.disabled=pending;
  if(on&&!dialog.open)exitOwned();
 }
 async function exitOwned(){
  if(active()!==stage)return;
  try{if(typeof doc.exitFullscreen==="function")await doc.exitFullscreen();else if(typeof doc.webkitExitFullscreen==="function")await doc.webkitExitFullscreen();}
  catch{say("全画面を解除できませんでした。Escキーまたは端末の全画面解除操作をお試しください。");}
  syncLabel();
 }
 function syncLabel(){const on=active()===stage;label.textContent=on?"全画面解除":"全画面表示";button.setAttribute("aria-pressed",String(on));}
 async function toggle(){
  if(pending||!dialog.open)return;
  say("");
  if(!supported()&&active()!==stage){say("この端末・ブラウザーでは全画面表示に対応していません。現在の拡大表示のまま利用できます。");return;}
  if(active()&&active()!==stage){say("別の全画面表示を解除してからお試しください。");return;}
  pending=true;button.disabled=true;
  try{
   if(active()===stage)await exitOwned();
   else if(standard())await stage.requestFullscreen();
   else await stage.webkitRequestFullscreen();
  }catch{say("全画面表示を開始できませんでした。ブラウザーの全画面表示機能をご利用ください。");}
  finally{pending=false;sync();if(!dialog.open)await exitOwned();}
 }
 button.addEventListener("click",toggle);
 doc.addEventListener("fullscreenchange",sync);
 doc.addEventListener("webkitfullscreenchange",sync);
 dialog.addEventListener("close",()=>{say("");exitOwned();});
 sync();
 return {toggle,sync};
}
if(typeof module==="object"&&module.exports)module.exports=bindFullscreen;
else for(const dialog of document.querySelectorAll("dialog"))if(dialog.querySelector("[data-projection-stage]"))bindFullscreen(document,dialog);
