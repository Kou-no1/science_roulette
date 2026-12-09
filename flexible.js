"use strict";
function bootFlexible(){
 const core=globalThis.FlexibleCore,hc=globalThis.HistoryCore,effects=globalThis.RouletteEffects,$=id=>document.getElementById(id);
 const colors=["#3936a4","#14654e","#a43f20","#a12b5c","#126785","#725216"],tints=["#eeedff","#e5f6ee","#fff0e8","#fcecf3","#e5f5fb","#fcf5dc"];
 let scope="single",single=core.fresh(),groupCount=4,selected=0,groups=Array.from({length:8},()=>core.fresh()),results=[],busy=false;
 let data=hc.empty(),writable=true,recordScope="single",recordUnit="",recordClass="",recordTime="",animationTimer=null,focusReturn=null,effectMode="instant";
 const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
 function saveNotice(msg){$("flex-save-status").textContent=msg;$("flex-save-status").hidden=!msg;}
 try{const raw=localStorage.getItem(hc.KEY);if(raw!==null)data=hc.decode(raw);}catch{writable=false;saveNotice("拡張モードの保存を読み込めません。元の記録を上書きせず、今回の操作だけ利用できます。");}
 function persist(){
  if(!writable)return false;
  try{localStorage.setItem(hc.KEY,JSON.stringify(data));return true;}
  catch{writable=false;saveNotice("端末に保存できません。JSONでバックアップしてください。");return false;}
 }
 const settings=()=>({scope,single,groupCount,groups});
 const unit=()=>$("unit-name").value.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,80);
 function loadSettings(){const c=hc.get(data),s=hc.clearAbsences(c.settings);scope=s.scope;single=s.single;groupCount=s.groupCount;groups=s.groups;selected=0;$("unit-name").value=c.unit;}
 function saveSettings(){data=hc.save(data,settings(),unit());persist();}
 function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type})),a=el("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 function openDialog(id){focusReturn=document.activeElement;$(id).showModal();}
 function closeDialog(id){$(id).close();}
 for(const id of ["flex-history-dialog","flex-project-dialog"])$(id).addEventListener("close",()=>{if(focusReturn?.isConnected&&!focusReturn.closest("[hidden]"))focusReturn.focus();focusReturn=null;});
 loadSettings();
 const current=()=>scope==="single"?single:groups[selected];
 function setCurrent(c){if(scope==="single")single=c;else groups[selected]=c;}
 function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;}
 function button(label,pressed,action){const b=el("button","",label);b.type="button";b.setAttribute("aria-pressed",String(pressed));b.addEventListener("click",action);return b;}
 function replaceChoices(id,items,selectedValue,action){const target=$(id);const focused=target.contains(document.activeElement)?document.activeElement?.dataset?.choice:undefined;target.replaceChildren();for(const [value,label] of items){const b=button(label,value===selectedValue,()=>{action(value);saveSettings();render();});b.dataset.choice=String(value);target.append(b);if(focused===String(value)&&!target.hidden)b.focus({preventScroll:true});}}
 function render(){
  const c=current();
  $("current-class").textContent=data.selected;
  $("flex-latest").disabled=hc.get(data).history.length===0;
  replaceChoices("class-choices",hc.CLASSES.map(k=>[k,k]),data.selected,k=>{
   if(k!==data.selected){saveSettings();data=hc.select(data,k);loadSettings();}
   setClassPanel(false);$("toggle-classes").focus({preventScroll:true});
  });
  for(const b of document.querySelectorAll("[data-scope]"))b.setAttribute("aria-pressed",String(b.dataset.scope===scope));
  $("batch-settings").hidden=scope!=="batch";
  replaceChoices("group-count",Array.from({length:8},(_,i)=>[i+1,(i+1)+"班"]),groupCount,n=>{groupCount=n;selected=Math.min(selected,n-1);});
  replaceChoices("group-tabs",Array.from({length:groupCount},(_,i)=>[i,(i+1)+"班"+(core.validate(groups[i])?"（要確認）":"")]),selected,n=>{selected=n;});
  $("member-title").textContent="2. "+(scope==="single"?"この班":(selected+1)+"班")+"の人数と出席者";
  replaceChoices("sizes",Array.from({length:5},(_,i)=>[i+2,(i+2)+"人"]),c.size,n=>setCurrent(core.resize(c,n)));
  const attendance=$("attendance"),focused=document.activeElement?.dataset?.member;
  attendance.replaceChildren();
  for(let n=1;n<=c.size;n++){
   const absent=c.absent.includes(n),b=button("",absent,()=>{setCurrent(core.toggleAbsent(current(),n));render();});b.dataset.member=String(n);
   b.setAttribute("aria-label",n+"番の欠席設定");
   b.append(el("strong","",n+"番"),el("small","",absent?"欠席":"出席"));attendance.append(b);if(focused===String(n))b.focus({preventScroll:true});
  }
  $("attendance-summary").textContent="出席 "+core.members(c).length+"人 ・ 欠席 "+c.absent.length+"人";
  const extra=$("extra-roles"),focusedExtra=document.activeElement?.dataset?.role;
  extra.replaceChildren();for(const r of core.extras){
   const on=c.extraIds.includes(r.id),b=button("",on,()=>{setCurrent(core.toggleExtra(current(),r.id));saveSettings();render();});b.dataset.role=r.id;b.append(el("strong","",r.icon+" "+r.name),el("small","",r.desc),el("span","selection",on?"選択済み":"追加する"));extra.append(b);if(focusedExtra===r.id)b.focus({preventScroll:true});
  }
  const error=scope==="single"?core.validate(c):groups.slice(0,groupCount).map((g,i)=>core.validate(g)?(i+1)+"班："+core.validate(g):"").filter(Boolean).join(" ");
  const status=$("config-status");
  status.className="cycle-summary"+(error?" blocked":"");
  const roles=core.roles(c).length,people=core.members(c).length;
  status.textContent=error||((scope==="batch"?"全"+groupCount+"班の設定ができました。 ":"")+roles+"役割を"+people+"人に割り当てます。"+(roles>people?" 一部の人が兼任します。":" 1人1役割です。")+(scope==="batch"?"（表示中の班）":""));
  const effectRoot=$("effect-choices"),effectFocus=effectRoot.contains(document.activeElement)?document.activeElement?.dataset?.effect:undefined;
  effectRoot.replaceChildren();
  for(const choice of effects.choices){const b=button("",effectMode===choice.id,()=>{effectMode=choice.id;render();});b.dataset.effect=choice.id;b.append(el("strong","",choice.name),el("small","",choice.desc));effectRoot.append(b);if(effectFocus===choice.id)b.focus({preventScroll:true});}
  $("draw").disabled=!!error||busy;
  $("draw").textContent=scope==="batch"?groupCount+"班まとめて抽選する":"役割を抽選する";
 }
 for(const r of core.baseRoles){const row=el("div","role-row"),icon=el("span","role-icon",r.icon),copy=el("div");icon.setAttribute("aria-hidden","true");copy.append(el("strong","",r.name),el("p","",r.desc));row.append(icon,copy);$("base-roles").append(row);}
 function setClassPanel(open){$("class-choices").hidden=!open;$("toggle-classes").setAttribute("aria-expanded",String(open));$("toggle-classes").textContent=open?"クラス一覧を閉じる":"クラスを変更する";}
 $("toggle-classes").addEventListener("click",()=>setClassPanel($("class-choices").hidden));
 $("apply-structure").addEventListener("click",()=>{
  if(!window.confirm("表示中の班の人数・追加役割を全"+groupCount+"班にコピーしますか？ 各班の欠席番号は人数の範囲内で維持します。"))return;
  const c=current();groups=groups.map((g,i)=>i<groupCount?{size:c.size,absent:g.absent.filter(n=>n<=c.size),extraIds:c.extraIds.slice()}:g);saveSettings();render();
 });
 for(const b of document.querySelectorAll("[data-scope]"))b.addEventListener("click",()=>{scope=b.dataset.scope;saveSettings();render();});
 $("apply-all").addEventListener("click",()=>{if(!window.confirm("表示中の班の人数・欠席・追加役割で、全"+groupCount+"班の設定を置き換えますか？"))return;const c=current();groups=groups.map((g,i)=>i<groupCount?{size:c.size,absent:c.absent.slice(),extraIds:c.extraIds.slice()}:g);saveSettings();render();});
 function buildResults(root){
  root.replaceChildren();
  for(const g of results){
   const block=el("article","group-result"),heading=recordScope==="single"?"この班":g.group+"班";block.append(el("h3","",heading),el("p","muted",g.absent.length?"欠席："+g.absent.map(n=>n+"番").join("、"):"欠席なし"));
   const grid=el("div","result-grid"),byMember={};
   for(const a of g.assignments){const card=el("div","result-card");card.style.setProperty("--member",colors[a.member-1]);card.style.setProperty("--tint",tints[a.member-1]);card.append(el("strong","",a.role.icon+" "+a.role.name),el("span","member-number",a.member+"番"),el("p","",a.role.desc));grid.append(card);(byMember[a.member]??=[]).push(a.role.name);}
   block.append(grid,el("p","assigned-summary",Object.entries(byMember).map(([n,rs])=>n+"番："+rs.join("・")).join(" ／ ")));root.append(block);
  }
  }
 function showResults(){
  buildResults($("flex-results"));$("result-summary").textContent=recordClass+" ・ "+(recordUnit||"単元未指定")+" ・ "+(recordScope==="single"?"この班":results.length+"班")+" ・ "+new Date(recordTime).toLocaleString("ja-JP");
  $("config-view").hidden=true;$("flex-rolling").hidden=true;$("flex-result").hidden=false;$("flex-result-title").focus({preventScroll:true});window.scrollTo(0,0);$("flex-announce").textContent="役割分担が決まりました。";
 }
 $("draw").addEventListener("click",()=>{
  if(busy||$("config-view").hidden||$("draw").disabled)return;
  busy=true;$("draw").disabled=true;
  try{
   const next=scope==="single"?[{group:1,absent:single.absent.slice(),assignments:core.draw(single)}]:core.drawBatch(groups.slice(0,groupCount));
   const when=new Date().toISOString();data=hc.record(data,settings(),unit(),next,when);persist();results=next;recordScope=scope;recordUnit=unit();recordClass=data.selected;recordTime=when;
   const frames=effects.plan(effectMode,results,reduce.matches);
   if(frames.length){
    $("config-view").hidden=true;$("flex-rolling").hidden=false;$("flex-rolling-title").focus({preventScroll:true});window.scrollTo(0,0);showFrame(frames,0);
   }else finishAnimation();
  }catch(e){busy=false;render();$("config-status").textContent=e.message;}
 });
 function showFrame(frames,i){
  if(!busy)return;if(reduce.matches||i>=frames.length){finishAnimation();return;}
  const f=frames[i],root=$("flex-animation"),cards=el("div","effect-frame-grid");
  root.replaceChildren(el("h3","",f.title));
  for(const item of f.items){const card=el("div","effect-frame-card");card.append(el("span","",item.label),el("strong","",item.value));cards.append(card);}
  root.append(cards);animationTimer=setTimeout(()=>showFrame(frames,i+1),f.duration);
 }
 function finishAnimation(){if(!busy)return;clearTimeout(animationTimer);animationTimer=null;busy=false;showResults();render();}
 if(reduce.addEventListener)reduce.addEventListener("change",e=>{if(e.matches&&busy)finishAnimation();});
 $("flex-skip").addEventListener("click",finishAnimation);
 $("return-config").addEventListener("click",()=>{$("flex-result").hidden=true;$("config-view").hidden=false;render();$("config-title").focus({preventScroll:true});window.scrollTo(0,0);});
 $("print-flex").addEventListener("click",()=>window.print());
 $("csv-flex").addEventListener("click",()=>{
  const rows=[["クラス","単元","班","役割","担当番号","欠席番号"],...results.flatMap(g=>g.assignments.map(a=>[recordClass,recordUnit,recordScope==="single"?"この班":g.group+"班",a.role.name,a.member,g.absent.join("・")]))];
  // Prevent spreadsheet formula execution from an optional user-entered unit name.
  const safe=v=>/^[\s]*[=+@-]/.test(String(v))?"\'"+String(v):String(v);
  const csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+safe(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=el("a");a.href=url;a.download="science-roles.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 });
 $("unit-name").addEventListener("change",()=>saveSettings());
 $("clear-absence").addEventListener("click",()=>{single={...single,absent:[]};groups=groups.map(g=>({...g,absent:[]}));saveSettings();render();});
 function renderHistory(){
  const root=$("flex-history-list");root.replaceChildren();const all=hc.get(data).history;
  const records=$("unit-filter").checked?all.filter(r=>r.unit===unit()):all;
  $("flex-history-title").textContent=data.selected+"の抽選履歴";
  if(!records.length)root.append(el("p","muted","該当する履歴はありません。"));
  for(const r of records){
   const row=el("article","history-row");row.append(el("strong","",new Date(r.time).toLocaleString("ja-JP")+" ・ "+(r.unit||"単元未指定")),el("p","muted",r.scope==="single"?"この班":r.results.length+"班"));
   const b=el("button","secondary","結果を表示する");b.type="button";b.addEventListener("click",()=>{results=r.results;recordScope=r.scope;recordUnit=r.unit;recordClass=data.selected;recordTime=r.time;closeDialog("flex-history-dialog");showResults();});row.append(b);root.append(row);
  }
 }
 $("flex-latest").addEventListener("click",()=>{const r=hc.get(data).history[0];if(!r)return;saveSettings();results=r.results;recordScope=r.scope;recordUnit=r.unit;recordClass=data.selected;recordTime=r.time;showResults();});
 $("flex-history").addEventListener("click",()=>{saveSettings();renderHistory();openDialog("flex-history-dialog");});
 $("unit-filter").addEventListener("change",renderHistory);
 $("close-flex-history").addEventListener("click",()=>closeDialog("flex-history-dialog"));
 $("project-flex").addEventListener("click",()=>{buildResults($("flex-project-content"));$("flex-project-title").textContent=recordClass+" ・ "+(recordUnit||"役割分担");openDialog("flex-project-dialog");});
 $("close-flex-project").addEventListener("click",()=>closeDialog("flex-project-dialog"));
 $("flex-backup").addEventListener("click",()=>{saveSettings();download(JSON.stringify(data,null,2),"science-roulette-flex-backup.json","application/json");});
 $("flex-restore").addEventListener("click",()=>$("flex-file").click());
 $("flex-file").addEventListener("change",async()=>{const input=$("flex-file"),file=input.files[0];input.value="";if(!file)return;try{if(file.size>8000000)throw Error("size");const restored=hc.decode(await file.text());if(busy||$("config-view").hidden)return;if(!window.confirm("拡張モードの全クラスの設定・履歴をバックアップの内容に置き換えますか？ 標準モードは変更しません。"))return;data=restored;writable=true;saveNotice("");persist();loadSettings();render();}catch{window.alert("対応するバックアップではありません。現在のデータは変更していません。");}});
 $("flex-clear").addEventListener("click",()=>{if(!window.confirm(data.selected+"の拡張モードの抽選履歴を消しますか？ 人数設定と他のクラスの履歴は残ります。"))return;data=hc.clear(data);persist();render();});
 window.addEventListener("storage",e=>{if(e.key===hc.KEY||e.key===null){writable=false;saveNotice("別のタブで拡張モードの記録が変更されました。上書きを防ぐため保存を停止しました。再読み込みして最新の記録を確認してください。");}});
 render();
}
bootFlexible();
