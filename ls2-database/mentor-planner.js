'use strict';
(() => {
 const {plates,stops,legNote,mapNotes}=window.LS2MentorGuide;
 const transit=window.LS2MentorTransit,feather=window.LS2MentorFeather,progress=window.LS2MentorProgress;
 const art='assets/mentor-atlas/';
 const I=id=>`<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
 const sources={dock:['遊戲碼頭','dock-ranks'],kimo:['幻殺傭兵團','kimo-ranks'],wind:['風之樂園','wind-ranks']};
 const source=k=>`<a href="${window.LS2.sources[sources[k][1]].url}" target="_blank" rel="noopener noreferrer">${sources[k][0]}</a>`;
 const has=id=>Object.hasOwn(stops,id);
 const pad=n=>String(n).padStart(2,'0');
 function mount(root,roster,params=new URLSearchParams()){
  const names=new Map(roster.map(row=>[row[0],row]));
  const name=id=>names.get(stops[id].skill)[1],when=id=>stops[id].time??names.get(stops[id].skill)[3];
  const store=progress.load(),saved=store.clocks.find(c=>c.id===store.current);
  const featherParam=params.get('feathers');
  let feathers=feather.budget(featherParam===null?saved.feathers:Number(featherParam));
  const title='<h2 id="mentor-title">選擇想學的第四項技能</h2><p id="mentor-goal-hint">選定後即可查看拜訪次序，目標導師會排在第十九站。</p>';
  const goalSelect=`<select id="mentor-goal" aria-describedby="mentor-goal-hint"><option value="" disabled selected>請選擇目標技能</option>${roster.map(([skill])=>{const id=Object.keys(stops).find(k=>stops[k].skill===skill);return `<option value="${id}">${skill}</option>`;}).join('')}</select>`;
  if(!['goal','station','connection','view','region'].some(k=>params.has(k))){
   root.className='mentor-planner';root.innerHTML=`<div class="mentor-head mentor-start">${title}<label class="sr" for="mentor-goal">目標技能</label>${goalSelect}</div>`;
   let child=null;const begin=(goal,resume=false)=>{
    const query=new URLSearchParams({goal,feathers});if(!resume)query.set('station',feather.route(goal,saved?.arrival==='night'?'night':'day',feathers).legs[0][1][0]);
    child=mount(root,roster,query);root.querySelector('#mentor-goal').focus({preventScroll:true});
   };
   root.querySelector('#mentor-goal').addEventListener('change',e=>{e.stopPropagation();begin(e.target.value);},{once:true});
   if(has(saved?.goal)){const resume=document.createElement('button');resume.className='mentor-continue';resume.textContent='繼續上次行程：'+(store.clocks.length>1?progress.label(store.current)+' · ':'')+stops[saved.goal].skill;resume.onclick=()=>begin(saved.goal,true);root.firstElementChild.append(resume);}
   return {destroy(){child?.destroy();}};
  }
  let arrival=saved?.arrival==='night'?'night':'day';
  let goal=has(params.get('goal'))?params.get('goal'):has(saved?.goal)?saved.goal:'bow';
  let plan,legs,order;
  function replan(){plan=feather.route(goal,arrival,feathers);legs=plan.legs;order=legs.flatMap(([,ids])=>ids);}
  replan();
  const doneFor=c=>new Set(Array.isArray(c?.done)?c.done.filter(has):[]);
  let done=doneFor(saved);
  let active=has(params.get('station'))?params.get('station'):has(saved?.active)?saved.active:order.find(id=>!done.has(id))??goal;
  const homePlate=id=>['monk','sword'].includes(id)||(id==='ferry'&&order.indexOf('monk')<order.indexOf('ferry'))?'island':'mainland';
  const times=()=>`<option value="day" ${arrival==='day'?'selected':''}>日間到島</option><option value="night" ${arrival==='night'?'selected':''}>夜間到島</option>`;
  const requestedRegion=params.get('region');
  let plate=plates[requestedRegion]?.boxes?.[active]?requestedRegion:plates[saved?.plate]?.boxes?.[active]?saved.plate:homePlate(active),zoom=null,grab=null;
  function save(){
   Object.assign(store.clocks.find(c=>c.id===store.current),{goal,arrival,feathers,done:[...done],active,plate});
   progress.write(store);
  }
  function syncSharedRoute(){
   const [path,query]=location.hash.split('?');
   if(path==='#/entry/quest-explorer'&&query){
    const p=new URLSearchParams(query);
    for(const [key,value] of Object.entries({goal,station:active,region:plate,feathers}))if(p.has(key))p.set(key,value);
    const updated=path+'?'+p;
    if(updated!==location.hash)history.replaceState(history.state,'',updated);
   }
  }
  const $=s=>root.querySelector(s);
  root.className='mentor-planner';
  root.innerHTML=`<div class="mentor-viewer"><div class="mentor-head mentor-start">${title}</div>
   <div class="mentor-plan-tools">
    <div class="mentor-clockbar"><label for="mentor-goal">目標技能${goalSelect}</label>
     <label for="mentor-clock">目前追蹤的砂時鐘<select id="mentor-clock"></select></label>
     <button type="button" data-add-mentor-clock>＋ 新增砂時鐘</button>
     <label for="mentor-feathers">出發時備有魔法之羽<select id="mentor-feathers"><option value="2">2 根</option><option value="1">1 根</option><option value="0">不使用</option></select></label>
    </div>
   </div>
   <div class="mentor-modebar"><div class="mentor-modes" role="group" aria-label="地圖版本"><button type="button" data-mapmode="terrain" aria-pressed="true">${I('map')} 互動地形圖</button><button type="button" data-mapmode="route" aria-pressed="false">${I('list')} 拜訪次序</button></div>
    <details class="mentor-reference"><summary>參考資料</summary><div class="mentor-reference-panel">
     <div class="mentor-feather-plan"></div>
     <details class="mentor-clock-help"><summary>如何同時跑多個砂時鐘？</summary>
      <ol><li>向神官領取一個砂時鐘，將手上的砂時鐘暫放地上，再領下一個，之後拾回。</li>
      <li>拜訪導師前，只把這次要更新的砂時鐘留在身上，先放下其他砂時鐘。交談後查看該鐘的遊戲內人數，再拾回其他砂時鐘。</li>
      <li>在本站選擇對應的砂時鐘，再勾選「已拜訪」。每個鐘分開保存目標技能和進度；它們的期限仍以遊戲內顯示為準。</li></ol>
      <p>同一角色共用羽毛。各鐘顯示的是各自的建議路線，合跑時不會自動合計或扣除羽毛。</p>
     </details>
     <button type="button" data-mapmode="original" aria-pressed="false">${I('image')} 查看攻略原圖</button>
    </div></details><button type="button" data-expand aria-expanded="false">${I('expand')} 全螢幕</button></div>
   <div class="mentor-geo-panel mentor-map-layout"><div class="mg-pane"></div><aside class="mg-transit-reader" aria-label="交通接駁詳情" hidden></aside></div>
   <div class="mentor-route-panel" hidden><div class="mentor-origin"><a href="#/maps?region=grenia&amp;layer=quest&amp;mark=sand-clock-start">${I('hourglass')} 砂時鐘起點：拉蘭王宮</a>${I('arrow')}<button type="button" data-bookend="end" class="mentor-destination" title="查看最後一站"></button></div>
    <div class="mentor-route-port" tabindex="0" role="region" aria-label="本站重繪分站圖，按站號查看導師"></div>
    <div class="mentor-maptools"><span>本站重繪 · 連線是拜訪次序，並非步行線。</span><div role="group" aria-label="路線圖縮放"><button type="button" data-route-scale="minus" aria-label="縮細路線圖">−</button><button type="button" data-route-scale="plus" aria-label="放大路線圖">＋</button><button type="button" data-route-scale="fit">適合闊度</button></div></div></div>
   <div class="mentor-archive-panel mentor-map-layout" hidden><figure class="mentor-figure"><div class="mentor-mapbar"><div class="mentor-tabs" role="group" aria-label="選擇原圖">${Object.entries(plates).map(([key,p])=>`<button type="button" data-plate="${key}">${p.label}</button>`).join('')}</div></div>
    <div class="mentor-viewport" tabindex="0" role="region" aria-label="技能師原圖；按人物框選站，可用方向鍵捲動"><div class="mentor-canvas"><img class="mentor-map-img" draggable="false" alt=""><div class="mentor-hotspots"></div></div></div>
    <div class="mentor-maptools"><span>${I('pin')} 按人物圖框查看位置</span><div role="group" aria-label="地圖縮放"><button data-scale="minus" aria-label="縮細地圖">−</button><button data-scale="plus" aria-label="放大地圖">＋</button><button data-scale="fit">全圖</button></div></div>
    <figcaption>小秉原圖 · 按人物圖框可在圖外查看找路說明。<span class="mentor-plate-note"></span><a class="mentor-original" target="_blank" rel="noopener">開原圖 ${I('external')}</a></figcaption></figure></div>
    <div class="mentor-strip"><label for="mentor-jump">跳站<select id="mentor-jump" aria-label="跳到行程中的一站"></select></label><span class="mentor-striptime"></span><button type="button" data-info aria-expanded="false" aria-controls="mentor-info">本站詳情 ${I('chevron')}</button></div>
    <section class="mentor-sheet" hidden id="mentor-info" aria-label="所選技能師"><button type="button" class="mentor-dismiss" data-dismiss aria-label="收起本站詳情">${I('close')}</button><div class="mentor-station"></div>
     <div class="mentor-turn"><button type="button" data-nav="-1">上一站</button><button type="button" data-resume hidden></button><button type="button" data-nav="1">下一站 ${I('arrow')}</button></div></section></div>
   <dialog class="mentor-lightbox" aria-label="全螢幕二轉建議路線"></dialog>
   <details class="mentor-index"><summary><span>${I('list')} 逐站文字清單</span><span class="mentor-count"></span></summary>
   <p>首十八站可按遊戲日夜調整，最後才與目標導師交談。限時為遊戲內七日；船期及步行時間未經實測，此路線優先省下已知接駁，不保證最快。</p>
   <label class="mentor-arrival">預計幾時到初始島？<select id="mentor-arrival" data-arrival>${times()}</select></label>
   <div class="mentor-legs"></div><p><a href="LifeStorm2-二轉行程核對.md" download>下載未計魔法之羽的十九條行程核對表（Markdown）</a></p></details>
   <div class="mentor-foot"><span>原圖：${source('dock')}　人物與日夜：${source('kimo')}　對讀：${source('wind')}</span><span>各砂時鐘的拜訪進度只會儲存在目前的瀏覽器。</span></div><div class="sr mentor-live" role="status"></div>`;
  const viewport=$('.mentor-viewport'),canvas=$('.mentor-canvas'),img=$('.mentor-map-img');
  const viewer=$('.mentor-viewer'),lightbox=$('.mentor-lightbox'),expand=$('[data-expand]'),sheet=$('.mentor-sheet');
  let mode=['route','original'].includes(params.get('view'))?params.get('view'):'terrain',oldOverflow='',disposed=false;
  const state=()=>({legs,order,active,goal,done,featherActions:plan.actions});
  const chart=window.LS2MentorChart.mount($('.mentor-route-port'),(id,keyboard)=>{
   visit(id,undefined,true);info(true);
   if(keyboard)$('[data-station="'+id+'"]')?.focus({preventScroll:true});
  });
  const geo=window.LS2MentorGeography.mount($('.mg-pane'),$('.mg-transit-reader'),(id,key)=>visit(id,key,true));
  function info(open){
   if(mode!=='route'){sheet.hidden=false;return;}
   sheet.hidden=!open;$('[data-info]').setAttribute('aria-expanded',String(open));
   if(open&&!viewer.classList.contains('is-expanded')){
    const r=viewer.getBoundingClientRect(),bar=$('.mentor-modebar').getBoundingClientRect();
    const bottom=$(mode==='route'?'.mentor-route-port':'.mentor-viewport').getBoundingClientRect().bottom;
    viewer.style.setProperty('--mentor-inspect-top',Math.max(bar.bottom-r.top+8,Math.min(bottom-8,window.innerHeight-18)-r.top-sheet.offsetHeight)+'px');
   }
  }
  function viewMode(next){
   mode=next;viewer.dataset.mode=next;$('.mentor-reference > summary').textContent=next==='original'?'攻略原圖':'參考資料';
   $('.mentor-route-panel').hidden=next!=='route';$('.mentor-archive-panel').hidden=next!=='original';$('.mentor-geo-panel').hidden=next!=='terrain';
   if(next==='route')$('.mentor-strip').after(sheet);else $(next==='terrain'?'.mentor-geo-panel':'.mentor-archive-panel').append(sheet);
   info(false);drawSheet();
   root.querySelectorAll('[data-mapmode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapmode===next)));
   if(next==='route')chart.update(state(),true);else if(next==='terrain')geo.update(state(),plate,true);else center();
  }
  $('.mentor-reference').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.currentTarget.open=false;e.currentTarget.querySelector('summary').focus();}});
  function sizeChanged(on){
   viewer.classList.toggle('is-expanded',on);expand.setAttribute('aria-expanded',String(on));
   expand.innerHTML=I(on?'close':'expand')+(on?' 離開全螢幕':' 全螢幕');
   requestAnimationFrame(()=>{if(disposed)return;if(mode==='route')chart.update(state(),true);else if(mode==='terrain')geo.resize();else center();});
  }
  function nativeChange(){if(!lightbox.open)sizeChanged(document.fullscreenElement===viewer);}
  function restore(){
   if(lightbox.open||viewer.parentElement!==lightbox)return;
   lightbox.before(viewer);document.body.style.overflow=oldOverflow;sizeChanged(false);
   if(!disposed)expand.focus({preventScroll:true});
  }
  async function toggleExpand(){
   if(lightbox.open){lightbox.close();restore();return;}
   if(document.fullscreenElement===viewer){await document.exitFullscreen();return;}
   if(document.fullscreenEnabled&&viewer.requestFullscreen){
    try{await viewer.requestFullscreen();return;}catch{/* Embedded previews and some phones disallow native fullscreen. */}
   }
   if(disposed)return;
   oldOverflow=document.body.style.overflow;lightbox.append(viewer);lightbox.showModal();document.body.style.overflow='hidden';sizeChanged(true);expand.focus({preventScroll:true});
  }
  document.addEventListener('fullscreenchange',nativeChange);lightbox.addEventListener('close',restore);
  const count=()=>done.size+' / 19 已拜訪';
  const stationNum=id=>pad(order.indexOf(id)+1);
  const labelFor=(c,own=c.id===store.current)=>{
   const skill=own?goal:c.goal,checked=own?done.size:doneFor(c).size;
   return progress.label(c.id)+(has(skill)?' · '+stops[skill].skill:'')+' · '+checked+'/19';
  };
  function drawClocks(){
   $('#mentor-clock').innerHTML=store.clocks.map(c=>`<option value="${c.id}" ${c.id===store.current?'selected':''}>${labelFor(c)}</option>`).join('');
   $('#mentor-feathers').value=String(feathers);
  }
  const stepText=a=>`第 ${stationNum(a.after)} 站後，飛往${a.hub.name}`;
  const transferLink=a=>`<a href="${a.hub.href}">${a.hub.name}地圖</a>`;
  function drawFeathers(){
   const saves=[plan.ships?'少搭 '+plan.ships+' 程船':'',plan.tunnels?'少走 '+plan.tunnels+' 段地下道':''].filter(Boolean).join('、');
   const open=$('.mentor-feather-plan details')?.open??false;
   $('.mentor-feather-plan').innerHTML=`<details ${open?'open':''}><summary>魔法之羽：${plan.actions.length?`安排 ${plan.actions.length} 根 · ${saves}`:'此路線不使用'}</summary>
    <p>開始計時前可先備兩根。每個遊戲日合計可向長老領兩根；跨日且仍有當日額度時，可到任何長老處補領。使用時可選有長老的城鎮，不需先學三轉回村言靈。</p>
    ${plan.actions.length?`<ol>${plan.actions.map(a=>`<li><button type="button" data-feather-stop="${a.after}">${stepText(a)}</button>；省去${a.replaces}，接第 ${stationNum(a.before)} 站。${a.explain} ${transferLink(a)}</li>`).join('')}</ol>
    <p>本路線按出發時持有量規劃，不假設途中必定跨日。船程比較以常規渡船走法為基準，不估算船期。</p>`:'<p>行程保留原有渡船及地下道路線，不需要依賴羽毛。</p>'}
    ${plan.extra?`<p class="mentor-feather-extra">可選補領：若已跨日並在長老處實際拿到羽毛，${stepText(plan.extra)}，省去${plan.extra.replaces}。若未拿到，按一般路線繼續。</p>`:''}
   </details>`;
  }
  function drawIndex(){
   drawClocks();
   $('.mentor-count').textContent=count();
   $('.mentor-destination').textContent='第 19 站：'+stops[goal].skill;
   $('#mentor-jump').innerHTML=order.map((id,i)=>`<option value="${id}" ${id===active?'selected':''}>${pad(i+1)}　${stops[id].skill} · ${name(id)}${done.has(id)?'（已訪）':''}</option>`).join('');
   $('.mentor-striptime').textContent=when(active);
   $('.mentor-legs').innerHTML=legs.map(([label,ids,key])=>`<section><h3>${label}</h3><ol start="${order.indexOf(ids[0])+1}">${ids.map(id=>`<li><button type="button" data-stop="${id}" ${active===id?'aria-current="step"':''}><span class="mentor-num">${pad(order.indexOf(id)+1)}</span><span>${stops[id].skill}<small>${name(id)}</small></span><span class="mentor-tag">${done.has(id)?'已訪':id===goal?'終點':when(id)==='只限日間'?'日間':''}</span></button></li>`).join('')}</ol><p class="mentor-leg-note">${legNote(key,goal,arrival,legs,plan.actions)}</p>${plan.actions.filter(a=>a.from===key).map(a=>`<p class="mentor-feather-leg"><strong>魔法之羽</strong> · ${stepText(a)} ${transferLink(a)}</p>`).join('')}</section>`).join('');
  }
  function drawSheet(){
   const s=stops[active],n=order.indexOf(active)+1;
   const [landmarkLabel,landmarkX,landmarkY]=s.landmark??[];
   const leg=legs.find(([,ids])=>ids.includes(active)),connection=transit.byStop[active];
   const transfers=plan.actions.filter(a=>a.after===active||a.before===active);
   const otherClocks=store.clocks.filter(c=>c.id!==store.current);
   const g=mode==='terrain'?geo.note(plate,active):null;
   const portraits=active==='mage'?[['tamasii','日'],['rabendoru','夜']]:active==='fire'?[['papihito','日'],['papiryu','夜']]:[[s.pic,'']];
   $('.mentor-station').innerHTML=`<div class="mentor-stationhead"><span>第 <b>${pad(n)}</b> / 19 站</span><button type="button" data-end ${active===goal?'disabled':''}>${I('flag')} 終點：${stops[goal].skill}</button></div>
    <div class="mentor-identity"><div class="mentor-portraits">${portraits.map(([file,t])=>`<span><img src="${art}${file}.gif" alt="${name(active)}${t?t+'間形態':''}">${t?`<small>${t}</small>`:''}</span>`).join('')}</div>
    <div><h3>${s.skill}</h3><p>${name(active)}</p></div></div>
    <div class="mentor-visit">
     ${active===goal?`<p class="mentor-finalnote">${done.has(goal)&&done.size<19?'這位導師已標記為已拜訪。如已在遊戲中交談，更改目標不會重置任務。':done.size===19?'已記錄十九站；實際進度以遊戲內砂時鐘為準。':'確認砂時鐘已記錄其餘十八位導師後，再與這位導師交談。'}</p>`:''}
     <label class="mentor-check"><input type="checkbox" ${done.has(active)?'checked':''}${otherClocks.length?' aria-describedby="mentor-current-clock"':''}> 已拜訪${name(active)}</label>
     ${otherClocks.length?`<small id="mentor-current-clock">只記入 <strong>${progress.label(store.current)}</strong></small>`:''}
    </div>
    <div class="mentor-find" aria-label="導師地點與找路提示">
     <div class="mentor-place">${I('pin')}<div><b>${s.place}</b><span>${s.coords}</span></div></div>
     <p class="mentor-time">${when(active)}</p><p class="mentor-tip">${s.tip}</p>
     ${landmarkLabel?`<p class="mentor-village">原圖地標：${landmarkLabel}（東 ${landmarkX}、南 ${landmarkY}）</p>`:''}
     ${s.extra?`<p class="mentor-tip">${s.extra}</p>`:''}
    </div>
    ${g?`<div class="mg-reading-anchor"><small>圖上標記 · ${g.kind}</small><b>${g.label}</b><span>東 ${g.xy[0]}　南 ${g.xy[1]}</span><p>${g.text}</p>${['mage','ferry'].includes(active)?`<button type="button" data-other-shore>${I('swap')} ${plate==='mainland'?'查看初始島':'查看大陸'}${active==='mage'?(plate==='mainland'?'小屋':'傳送位置記錄'):'碼頭'}</button>`:''}</div>`:''}
    <div class="mentor-leg-reading"><b>本段行程</b>${leg[2]==='island'?`<label class="mentor-arrival">預計到島時段<select data-arrival>${times()}</select></label>`:''}<p>${legNote(leg[2],goal,arrival,legs,plan.actions)}</p>
     ${transfers.map(a=>`<p class="mentor-feather-leg"><strong>魔法之羽</strong> · ${stepText(a)}；省去${a.replaces}。 ${transferLink(a)}</p>`).join('')}
     ${connection?`<button type="button" data-show-link="${connection}">⇄ 地圖：${transit.routes[connection].name}</button>`:''}</div>
    ${s.link?`<a class="mentor-floor" href="${s.link[0]}">${I('map')} ${s.link[1]}</a>`:''}
    ${s.variants?`<details class="mentor-variants"><summary>資料差異與來源</summary><dl>${s.variants.map(([k,v])=>`<div><dt>${source(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></details>`:''}
    ${otherClocks.length?`<div class="mentor-clock-station"><p>在遊戲內只帶要更新的那一個砂時鐘交談。</p>
     <p><b>其他砂時鐘的本站進度</b></p><ul>${otherClocks.map(c=>{
      const marks=doneFor(c),locked=active===c.goal&&[...marks].filter(id=>id!==active).length<18;
      const text=marks.has(active)?'已訪':locked?'終點・先完成其他 18 站':active===c.goal?'終點・可核對遊戲進度':'未訪';
      return `<li><button type="button" data-clock-at-stop="${c.id}">${labelFor(c)} <small>${text}</small></button></li>`;
     }).join('')}</ul></div>`:''}`;
   $('[data-nav="-1"]').disabled=n===1;
   const resumeId=order.find(id=>!done.has(id)&&id!==active),resume=n===19&&Boolean(resumeId);
   $('[data-nav="1"]').hidden=resume;$('[data-nav="1"]').disabled=n===19;
   $('[data-resume]').hidden=!resume;
   if(resume)$('[data-resume]').innerHTML=`去第 ${pad(order.indexOf(resumeId)+1)} 站${done.size?'繼續':'開始'} ${I('arrow')}`;
   $('.mentor-live').textContent=`${progress.label(store.current)}：第 ${n} 站，${s.skill}，${name(active)}。終點：${stops[goal].skill}。${count()}。`;
  }
  function minimum(){const p=plates[plate];return Math.min(viewport.clientWidth,viewport.clientHeight*p.w/p.h);}
  function maximum(){return Math.max(minimum(),plates[plate].w*3.5);}
  function setSize(width){
   const w=Math.min(maximum(),Math.max(minimum(),width));canvas.style.width=w+'px';
   canvas.classList.toggle('small-print',w<350);
   $('[data-scale="minus"]').disabled=w<=minimum()+1;$('[data-scale="plus"]').disabled=w>=maximum()-1;
   return w;
  }
  function center(){
   if(!viewport.clientWidth)return;
   canvas.classList.toggle('is-fitted',zoom==='fit');
   const p=plates[plate],box=p.boxes[active],w=setSize(zoom==='fit'?minimum():zoom??Math.min(viewer.classList.contains('is-expanded')?1050:760,Math.max(450,viewport.clientWidth)));
   const [x,y,bw,bh]=box;
   viewport.scrollLeft=canvas.offsetLeft+(x+bw/2)*w/p.w-viewport.clientWidth/2;
   viewport.scrollTop=canvas.offsetTop+(y+bh/2)*w/p.w-viewport.clientHeight/2;
  }
  function scale(value,point){
   if(value==='fit'){zoom='fit';center();return;}
   const vr=viewport.getBoundingClientRect(),cr=canvas.getBoundingClientRect();
   const x=point?point[0]-vr.left:viewport.clientWidth/2,y=point?point[1]-vr.top:viewport.clientHeight/2;
   const fx=(vr.left+x-cr.left)/cr.width,fy=(vr.top+y-cr.top)/cr.height;
   zoom=setSize(cr.width*(value==='plus'?1.25:0.8));canvas.classList.remove('is-fitted');
   viewport.scrollLeft=canvas.offsetLeft+fx*canvas.clientWidth-x;
   viewport.scrollTop=canvas.offsetTop+fy*canvas.clientHeight-y;
  }
  function drawMap(){
   const p=plates[plate];img.src=art+p.file;img.width=p.w;img.height=p.h;img.alt=p.label+'二轉原攻略：人物框有箭嘴指向相關地點。';
   $('.mentor-original').href=img.src;$('.mentor-plate-note').textContent=mapNotes[plate];canvas.style.aspectRatio=p.w+' / '+p.h;
   root.querySelectorAll('[data-plate]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plate===plate)));
   $('.mentor-hotspots').innerHTML=Object.entries(p.boxes).map(([id,[x,y,w,h]])=>`<button type="button" data-hot="${id}" aria-pressed="${id===active}" aria-label="${stops[id].skill}：${name(id)}，第 ${order.indexOf(id)+1} 站" title="${stops[id].skill} · ${name(id)}" style="left:${100*x/p.w}%;top:${100*y/p.h}%;width:${100*w/p.w}%;height:${100*h/p.h}%"><span>${pad(order.indexOf(id)+1)}</span></button>`).join('');
  }
  function visit(id,explicitPlate,keepView=false){
   geo.closeTransit();
   active=id;plate=explicitPlate??(id!=='ferry'&&plates[plate].boxes[id]?plate:homePlate(id));
   drawSheet();drawIndex();drawMap();chart.update(state(),!keepView);if(mode==='terrain')geo.update(state(),plate,!keepView);if(!keepView)center();if(mode!=='route')sheet.scrollTop=0;save();
  }
  function changeClock(id,sameStation=false){
   const next=store.clocks.find(c=>c.id===id);
   if(!next||id===store.current)return;
   save();store.current=id;
   goal=has(next.goal)?next.goal:goal;
   arrival=next.arrival==='night'?'night':'day';feathers=feather.budget(next.feathers);done=doneFor(next);
   replan();drawFeathers();
   $('#mentor-goal').value=goal;$('#mentor-arrival').value=arrival;
   const idToShow=sameStation?active:has(next.active)?next.active:order.find(id=>!done.has(id))??goal;
   const region=sameStation?plate:plates[next.plate]?.boxes[idToShow]?next.plate:homePlate(idToShow);
   visit(idToShow,region);
   syncSharedRoute();
   if(sameStation){info(true);$('.mentor-check input').focus({preventScroll:true});}
  }
  $('#mentor-goal').value=goal;$('#mentor-arrival').value=arrival;
  root.addEventListener('change',e=>{
   if(e.target.id==='mentor-goal'){goal=e.target.value;replan();drawFeathers();info(false);visit(goal,homePlate(goal));syncSharedRoute();}
   else if(e.target.id==='mentor-clock'){changeClock(Number(e.target.value));}
   else if(e.target.id==='mentor-feathers'){feathers=feather.budget(Number(e.target.value));replan();drawFeathers();visit(active,homePlate(active));syncSharedRoute();}
   else if(e.target.hasAttribute('data-arrival')){const inSheet=e.target.id!=='mentor-arrival';arrival=e.target.value;replan();drawFeathers();$('#mentor-arrival').value=arrival;visit(active,homePlate(active));if(inSheet)$('.mentor-sheet [data-arrival]').focus({preventScroll:true});}
   else if(e.target.id==='mentor-jump'){visit(e.target.value);info(true);}
   else if(e.target.matches('.mentor-check input')){e.target.checked?done.add(active):done.delete(active);drawSheet();drawIndex();chart.update(state());if(mode==='terrain')geo.update(state(),plate);save();$('.mentor-check input').focus({preventScroll:true});}
  });
  root.addEventListener('click',e=>{
   const ref=$('.mentor-reference');
   if(ref.open&&!ref.contains(e.target))ref.open=false;
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-add-mentor-clock')){changeClock(progress.add(store));$('#mentor-goal').focus({preventScroll:true});return;}
   if(b.dataset.clockAtStop){changeClock(Number(b.dataset.clockAtStop),true);return;}
   if(b.dataset.featherStop){ref.open=false;visit(b.dataset.featherStop);info(true);$('.mentor-check input').focus({preventScroll:true});return;}
   if(b.hasAttribute('data-expand')){toggleExpand();return;}
   if(b.dataset.showLink){viewMode('terrain');geo.openContext(b.dataset.showLink);$('.mg-transit-reader select').focus({preventScroll:true});return;}
   if(b.hasAttribute('data-other-shore')){visit(active,plate==='mainland'?'island':'mainland');return;}
   if(b.hasAttribute('data-info')){info(sheet.hidden);return;}
   if(b.hasAttribute('data-dismiss')){info(false);$('[data-info]').focus({preventScroll:true});return;}
   if(b.dataset.mapmode){const ref=$('.mentor-reference');ref.open=false;info(false);viewMode(b.dataset.mapmode);if(b.dataset.mapmode==='original')ref.querySelector('summary').focus();return;}
   if(b.dataset.routeScale){chart.zoom(b.dataset.routeScale);return;}
   if(b.dataset.bookend){info(false);visit(b.dataset.bookend==='start'?order[0]:goal);return;}
   if(b.dataset.hot){const id=b.dataset.hot;visit(id,plate,true);info(true);$('.mentor-hotspots [data-hot="'+id+'"]').focus({preventScroll:true});}
   else if(b.dataset.stop){const id=b.dataset.stop;visit(id);viewer.scrollIntoView({block:'start'});info(true);$('.mentor-identity h3').setAttribute('tabindex','-1');$('.mentor-identity h3').focus({preventScroll:true});}
   else if(b.dataset.plate){info(false);const key=b.dataset.plate;if(plate!==key){const id=plates[key].boxes[active]?active:order.find(k=>plates[key].boxes[k]&&!done.has(k))??Object.keys(plates[key].boxes)[0];visit(id,key);}}
   else if(b.hasAttribute('data-end')){visit(goal,homePlate(goal));$('.mentor-check input').focus({preventScroll:true});}
   else if(b.hasAttribute('data-resume')){visit(order.find(id=>!done.has(id)&&id!==active));$('[data-nav="1"]').focus({preventScroll:true});}
   else if(b.dataset.nav)visit(order[order.indexOf(active)+Number(b.dataset.nav)]);
   else if(b.dataset.scale)scale(b.dataset.scale);
  });
  viewport.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||!e.deltaY)return;e.preventDefault();scale(e.deltaY<0?'plus':'minus',[e.clientX,e.clientY]);},{passive:false});
  viewport.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&!e.target.closest('button')){grab=[e.clientX,e.clientY,viewport.scrollLeft,viewport.scrollTop];viewport.setPointerCapture(e.pointerId);}});
  viewport.addEventListener('pointermove',e=>{if(grab){viewport.scrollLeft=grab[2]+grab[0]-e.clientX;viewport.scrollTop=grab[3]+grab[1]-e.clientY;}});
  viewport.addEventListener('lostpointercapture',()=>{grab=null;});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!viewer.classList.contains('is-expanded')&&!sheet.hidden){info(false);$('[data-info]').focus({preventScroll:true});}});
  drawFeathers();viewMode(mode);visit(active,plate);
  if(mode==='terrain'&&Object.hasOwn(transit.routes,params.get('connection'))){const id=params.get('connection');geo.openLink(id,params.get('side')==='1'&&transit.routes[id].nodes[1].xy?1:0);}
  const resize=new ResizeObserver(center);resize.observe(viewport,{box:'border-box'});
  return {destroy(){disposed=true;resize.disconnect();chart.destroy();geo.destroy();document.removeEventListener('fullscreenchange',nativeChange);if(lightbox.open){lightbox.close();restore();}}};
 }
 window.LS2MentorPlanner={mount};
})();
