"use strict";
(function(){
 const status=document.getElementById("pwa-status");if(!status)return;
 function say(msg){status.textContent=msg;status.hidden=false;}
 if(!("serviceWorker" in navigator)||!window.isSecureContext){say("このブラウザーではオフライン準備に対応していません。通常の通信で利用できます。");return;}
 const script=new URL("./sw.js",location.href).href;
 function controlled(){return navigator.serviceWorker.controller?.scriptURL===script;}
 function show(reg){
  if(reg.waiting){say("新しい版があります。授業が終わったら、アプリのタブをすべて閉じて開き直してください。");return;}
  if(controlled()){say("オフライン利用準備済み（授業前に通信を切って確認してください）。");return;}
  if(reg.active){say("オフライン準備が完了しました。通信中に一度再読み込みしてください。");return;}
  say("オフライン用ファイルを準備しています。");
 }
 say("オフライン対応を確認しています。");
 navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(reg=>{
  show(reg);
  function watch(worker){if(!worker)return;worker.addEventListener("statechange",()=>{if(worker.state==="redundant"&&!reg.active)say("オフライン準備に失敗しました。通信中に開き直してください。");else show(reg);});}
  watch(reg.installing);reg.addEventListener("updatefound",()=>watch(reg.installing));
  navigator.serviceWorker.addEventListener("controllerchange",()=>show(reg));
 }).catch(()=>say("オフライン準備に失敗しました。通信中は通常どおり使えます。"));
})();
