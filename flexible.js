"use strict";
function bootFlexible(){
 const core=globalThis.FlexibleCore,$=id=>document.getElementById(id);
 const colors=["#3936a4","#14654e","#a43f20","#a12b5c","#126785","#725216"],tints=["#eeedff","#e5f6ee","#fff0e8","#fcecf3","#e5f5fb","#fcf5dc"];
 let scope="single",single=core.fresh(),groupCount=4,selected=0,groups=Array.from({length:8},()=>core.fresh()),results=[],busy=false;
 const current=()=>scope==="single"?single:groups[selected];
 function setCurrent(c){if(scope==="single")single=c;else groups[selected]=c;}
 function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;}
 function button(label,pressed,action){const b=el("button","",label);b.type="button";b.setAttribute("aria-pressed",String(pressed));b.addEventListener("click",action);return b;}
 function replaceChoices(id,items,selectedValue,action){const target=$(id);const focused=target.contains(document.activeElement)?document.activeElement?.dataset?.choice:undefined;target.replaceChildren();for(const [value,label] of items){const b=button(label,value===selectedValue,()=>{action(value);render();});b.dataset.choice=String(value);target.append(b);if(focused===String(value))b.focus({preventScroll:true});}}
 function render(){
  const c=current();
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
   const on=c.extraIds.includes(r.id),b=button("",on,()=>{setCurrent(core.toggleExtra(current(),r.id));render();});b.dataset.role=r.id;b.append(el("strong","",r.icon+" "+r.name),el("small","",r.desc),el("span","selection",on?"選択済み":"追加する"));extra.append(b);if(focusedExtra===r.id)b.focus({preventScroll:true});
  }
  const error=scope==="single"?core.validate(c):groups.slice(0,groupCount).map((g,i)=>core.validate(g)?(i+1)+"班："+core.validate(g):"").filter(Boolean).join(" ");
  const status=$("config-status");
  status.className="cycle-summary"+(error?" blocked":"");
  const roles=core.roles(c).length,people=core.members(c).length;
  status.textContent=error||((scope==="batch"?"全"+groupCount+"班の設定ができました。 ":"")+roles+"役割を"+people+"人に割り当てます。"+(roles>people?" 一部の人が兼任します。":" 1人1役割です。")+(scope==="batch"?"（表示中の班）":""));
  $("draw").disabled=!!error||busy;
  $("draw").textContent=scope==="batch"?groupCount+"班まとめて抽選する":"役割を抽選する";
 }
 for(const r of core.baseRoles){const row=el("div","role-row"),icon=el("span","role-icon",r.icon),copy=el("div");icon.setAttribute("aria-hidden","true");copy.append(el("strong","",r.name),el("p","",r.desc));row.append(icon,copy);$("base-roles").append(row);}
 for(const b of document.querySelectorAll("[data-scope]"))b.addEventListener("click",()=>{scope=b.dataset.scope;render();});
 $("apply-all").addEventListener("click",()=>{if(!window.confirm("表示中の班の人数・欠席・追加役割で、全"+groupCount+"班の設定を置き換えますか？"))return;const c=current();groups=groups.map((g,i)=>i<groupCount?{size:c.size,absent:c.absent.slice(),extraIds:c.extraIds.slice()}:g);render();});
 function showResults(){
  const root=$("flex-results");root.replaceChildren();
  $("result-summary").textContent=(scope==="single"?"この班":results.length+"班")+" ・ 標準モードの記録には保存しません。";
  for(const g of results){
   const block=el("article","group-result"),heading=scope==="single"?"この班":g.group+"班";block.append(el("h3","",heading),el("p","muted",g.absent.length?"欠席："+g.absent.map(n=>n+"番").join("、"):"欠席なし"));
   const grid=el("div","result-grid"),byMember={};
   for(const a of g.assignments){const card=el("div","result-card");card.style.setProperty("--member",colors[a.member-1]);card.style.setProperty("--tint",tints[a.member-1]);card.append(el("strong","",a.role.icon+" "+a.role.name),el("span","member-number",a.member+"番"),el("p","",a.role.desc));grid.append(card);(byMember[a.member]??=[]).push(a.role.name);}
   block.append(grid,el("p","assigned-summary",Object.entries(byMember).map(([n,rs])=>n+"番："+rs.join("・")).join(" ／ ")));root.append(block);
  }
  $("config-view").hidden=true;$("flex-result").hidden=false;$("flex-result-title").focus({preventScroll:true});window.scrollTo(0,0);
 }
 $("draw").addEventListener("click",()=>{
  if(busy||$("config-view").hidden||$("draw").disabled)return;
  busy=true;$("draw").disabled=true;
  try{results=scope==="single"?[{group:1,absent:single.absent.slice(),assignments:core.draw(single)}]:core.drawBatch(groups.slice(0,groupCount));showResults();}
  catch(e){$("config-status").textContent=e.message;}
  finally{busy=false;render();}
 });
 $("return-config").addEventListener("click",()=>{$("flex-result").hidden=true;$("config-view").hidden=false;render();$("config-title").focus({preventScroll:true});window.scrollTo(0,0);});
 $("print-flex").addEventListener("click",()=>window.print());
 $("csv-flex").addEventListener("click",()=>{
  const rows=[["班","役割","担当番号","欠席番号"],...results.flatMap(g=>g.assignments.map(a=>[scope==="single"?"この班":g.group+"班",a.role.name,a.member,g.absent.join("・")]))];
  const csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=el("a");a.href=url;a.download="science-roles.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 });
 render();
}
bootFlexible();
