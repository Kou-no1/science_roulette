"use strict";
function boot(){
 const core=globalThis.RouletteCore;
 const $=id=>document.getElementById(id);
 const roles=[
  {name:"予想発表",icon:"💬",desc:"班の予想を代表してクラスに発表する"},
  {name:"考察発表",icon:"🔭",desc:"班の考察を代表してクラスに発表する"},
  {name:"結果・考察記録",icon:"✏️",desc:"実験の結果と考察をワークシートに記録する"},
  {name:"学習リーダー",icon:"⭐",desc:"班の話し合いをリードし、進行を担当する"}
 ];
 const colors=["#3936a4","#14654e","#a43f20","#a12b5c"],tints=["#eeedff","#e5f6ee","#fff0e8","#fcecf3"];
 const key="manabitane.science-roulette.v1";
 let state=core.freshState(),writable=true,spinning=false,current=null,activeTimer=null,lastFocus=null;
 const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
 const label=k=>k==="0"?"この班":k+"班";
 const modeLabel=m=>m==="rotation"?"ローテーション":"ランダム抽選";
 const dateLabel=t=>new Date(t).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
 function notice(t){$("storage-notice").textContent=t;$("storage-notice").hidden=!t;}
 try{const raw=localStorage.getItem(key);if(raw!==null)state=core.decode(raw);}catch{writable=false;notice("保存された記録を読み込めません。この状態では元のデータを上書きせず、今回の操作だけできます。");}
 function persist(){
  if(!writable)return false;
  try{localStorage.setItem(key,JSON.stringify(state));notice("");return true;}
  catch{writable=false;notice("端末に保存できません。ページを閉じる前にバックアップしてください。");return false;}
 }
 function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
 function roleCard(index){const r=roles[index],row=el("div","role-row"),icon=el("span","role-icon",r.icon),copy=el("div");icon.setAttribute("aria-hidden","true");copy.append(el("strong","",r.name),el("p","",r.desc));row.append(icon,copy);return row;}
 roles.forEach((_,i)=>$("roles").append(roleCard(i)));
 function refresh(){
  const g=core.getGroup(state);
  $("group-label").textContent=label(state.selected);
  $("last-result").disabled=!g.history.length;
  $("cycle-summary").textContent=g.cursor===4?"ローテーション：4回完了！ 次は新しい組み合わせです。":"ローテーション：次は "+(g.cursor+1)+" / 4 回目";
  for(const b of $("group-buttons").children)b.setAttribute("aria-pressed",String(b.dataset.group===state.selected));
 }
 for(const k of core.GROUPS){const b=el("button","",label(k));b.type="button";b.dataset.group=k;b.addEventListener("click",()=>{if(spinning)return;state=core.select(state,k);persist();refresh();});$("group-buttons").append(b);}
 function show(id){for(const s of ["setup","rolling","result"])$(s).hidden=s!==id;const target=$(id+"-title");if(target){if(!target.hasAttribute("tabindex"))target.tabIndex=-1;target.focus({preventScroll:true});}window.scrollTo(0,0);}
 function buildCards(target,record){
  target.replaceChildren();
  roles.forEach((r,i)=>{const n=record.order[i],card=el("article","result-card");card.style.setProperty("--member",colors[n]);card.style.setProperty("--tint",tints[n]);card.append(el("strong","",r.icon+" "+r.name),el("span","member-number",(n+1)+"番"),el("p","",r.desc));target.append(card);});
 }
 function showResult(record){
  current=record;
  buildCards($("result-cards"),record);
  $("result-meta").textContent=label(state.selected)+" ・ "+modeLabel(record.mode)+(record.round?" "+record.round+" / 4 回目":"")+" ・ "+dateLabel(record.time);
  $("result-note").textContent=record.mode==="rotation"?(record.round===4?"4回のローテーションが完了しました。":"4回で全員が全役割を担当します。次の単元で続きを使えます。"):"ランダム抽選はローテーションの進み具合を変えません。";
  show("result");
  $("announce").textContent="役割が決まりました。"+roles.map((r,i)=>r.name+"、"+(record.order[i]+1)+"番。").join("");
 }
 function finish(){
  if(!spinning)return;
  clearInterval(activeTimer);activeTimer=null;spinning=false;
  for(const b of document.querySelectorAll("[data-mode]"))b.disabled=false;
  showResult(current);
 }
 function start(mode){
  if(spinning||$("setup").hidden)return;
  spinning=true;
  for(const b of document.querySelectorAll("[data-mode]"))b.disabled=true;
  const a=core.draw(state,mode);
  state=a.state;current=a.record;persist();refresh();
  if(reduce.matches||$("no-motion").checked){finish();return;}
  $("rolling-mode").textContent=modeLabel(mode);
  $("drums").replaceChildren();
  const nums=roles.map((r,i)=>{const drum=el("div","drum"),num=el("span","drum-number",(i+1)+"番");drum.append(el("strong","",r.icon+" "+r.name),num);$("drums").append(drum);return num;});
  show("rolling");
  const startAt=performance.now();
  activeTimer=setInterval(()=>{
   const elapsed=performance.now()-startAt;
   nums.forEach((num,i)=>{if(elapsed>=1100+200*i){num.textContent=(current.order[i]+1)+"番";num.parentElement.classList.add("done");}else num.textContent=((Math.floor(elapsed/100)+i)%4+1)+"番";});
   if(elapsed>=1900)finish();
  },100);
 }
 for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",()=>start(b.dataset.mode));
 $("skip").addEventListener("click",finish);
 if(reduce.addEventListener)reduce.addEventListener("change",e=>{if(e.matches)finish();});
 $("back").addEventListener("click",()=>{refresh();show("setup");});
 $("last-result").addEventListener("click",()=>{const r=core.getGroup(state).history[0];if(r)showResult(r);});
 function openDialog(id){lastFocus=document.activeElement;$(id).showModal();}
 for(const b of document.querySelectorAll("[data-close]"))b.addEventListener("click",()=>$(b.dataset.close).close());
 for(const id of ["projection","history"])$(id).addEventListener("close",()=>{if(lastFocus?.isConnected)lastFocus.focus();lastFocus=null;});
 $("project").addEventListener("click",()=>{if(!current)return;buildCards($("project-cards"),current);$("project-group").textContent=label(state.selected)+" ・ "+modeLabel(current.mode);openDialog("projection");});
 $("print").addEventListener("click",()=>window.print());
 $("show-history").addEventListener("click",()=>{
  const target=$("history-content");target.replaceChildren();
  $("history-title").textContent=label(state.selected)+"の記録";
  const history=core.getGroup(state).history;
  if(!history.length)target.append(el("p","muted","まだ記録はありません。"));
  for(const r of history){const row=el("article","history-row");row.append(el("strong","",dateLabel(r.time)+" ・ "+modeLabel(r.mode)+(r.round?" "+r.round+"/4":"")),el("p","",roles.map((role,i)=>role.name+"："+(r.order[i]+1)+"番").join("　")));target.append(row);}
  openDialog("history");
 });
 $("backup").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="science-roulette-backup.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 });
 $("restore").addEventListener("click",()=>$("restore-file").click());
 $("restore-file").addEventListener("change",async()=>{
  const input=$("restore-file"),file=input.files[0];input.value="";if(!file)return;
  try{
   if(file.size>1000000)throw Error("size");
   const restored=core.decode(await file.text());
   if(!window.confirm("バックアップの全ての班の記録で、現在の記録を置き換えます。よろしいですか？"))return;
   if(spinning||$("setup").hidden)return;
   state=restored;writable=true;persist();refresh();$("announce").textContent="バックアップを読み込みました。";
  }catch{window.alert("対応するバックアップを読み込めませんでした。現在の記録は変更していません。");}
 });
 $("reset-group").addEventListener("click",()=>{
  if(!window.confirm(label(state.selected)+"の抽選履歴とローテーションを消しますか？ 他の班は残ります。"))return;
  state=core.resetGroup(state);persist();refresh();
 });
 window.addEventListener("storage",e=>{
  if(e.key===key||e.key===null){writable=false;notice("別のタブで記録が変更されました。上書きを防ぐため保存を停止しました。ページを再読み込みして最新の記録を確認してください。");}
 });
 refresh();
}
boot();
