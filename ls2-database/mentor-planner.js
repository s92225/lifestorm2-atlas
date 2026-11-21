'use strict';
(() => {
 const {plates,stops,itinerary,legNote}=window.LS2MentorGuide;
 const transit=window.LS2MentorTransit;
 const art='assets/mentor-atlas/',storageKey='ls2.explorer-itinerary.v1';
 const I=id=>`<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
 const sources={dock:['遊戲碼頭','dock-ranks'],kimo:['幻殺傭兵團','kimo-ranks'],wind:['風之樂園','wind-ranks']};
 const source=k=>`<a href="${window.LS2.sources[sources[k][1]].url}" target="_blank" rel="noopener noreferrer">${sources[k][0]}</a>`;
 const has=id=>Object.hasOwn(stops,id);
 const pad=n=>String(n).padStart(2,'0');
 function mount(root,roster,params=new URLSearchParams()){
  const names=new Map(roster.map(row=>[row[0],row]));
  const name=id=>names.get(stops[id].skill)[1],when=id=>stops[id].time??names.get(stops[id].skill)[3];
  let saved;try{saved=JSON.parse(localStorage.getItem(storageKey));}catch{}
  const header=`<div class="mentor-head mentor-start"><small>二轉路線規劃</small><h2 id="mentor-title"><label for="mentor-goal">選擇想學的第四項技能</label></h2><p id="mentor-goal-hint">選定後即可查看拜訪次序，目標導師會排在第十九站。</p>
   <select id="mentor-goal" aria-describedby="mentor-goal-hint"><option value="" disabled selected>請選擇目標技能</option>${roster.map(([skill])=>{const id=Object.keys(stops).find(k=>stops[k].skill===skill);return `<option value="${id}">${skill}</option>`;}).join('')}</select></div>`;
  if(!['goal','station','connection','view','region'].some(k=>params.has(k))){
   root.className='mentor-planner';root.innerHTML=header;
   let child=null;const begin=(goal,resume=false)=>{
    const query=new URLSearchParams({goal});if(!resume)query.set('station',itinerary(goal,saved?.arrival==='night'?'night':'day')[0][1][0]);
    child=mount(root,roster,query);root.querySelector('#mentor-goal').focus({preventScroll:true});
   };
   root.querySelector('#mentor-goal').addEventListener('change',e=>{e.stopPropagation();begin(e.target.value);},{once:true});
   if(has(saved?.goal)){const resume=document.createElement('button');resume.className='mentor-continue';resume.textContent='繼續上次行程：'+stops[saved.goal].skill;resume.onclick=()=>begin(saved.goal,true);root.firstElementChild.append(resume);}
   return {destroy(){child?.destroy();}};
  }
  let arrival=saved?.arrival==='night'?'night':'day';
  let goal=has(params.get('goal'))?params.get('goal'):has(saved?.goal)?saved.goal:'bow', legs=itinerary(goal,arrival), order=legs.flatMap(([,ids])=>ids);
  const done=new Set(Array.isArray(saved?.done)?saved.done.filter(has):[]);
  let active=has(params.get('station'))?params.get('station'):has(saved?.active)?saved.active:order.find(id=>!done.has(id))??goal;
  const homePlate=id=>['monk','sword'].includes(id)||(id==='ferry'&&order.indexOf('monk')<order.indexOf('ferry'))?'island':'mainland';
  const times=()=>`<option value="day" ${arrival==='day'?'selected':''}>日間到島</option><option value="night" ${arrival==='night'?'selected':''}>夜間到島</option>`;
  const requestedRegion=params.get('region');
  let plate=plates[requestedRegion]?.boxes?.[active]?requestedRegion:plates[saved?.plate]?.boxes?.[active]?saved.plate:homePlate(active),zoom=null,grab=null;
  function save(){try{localStorage.setItem(storageKey,JSON.stringify({goal,arrival,done:[...done],active,plate}));}catch{}}
  const $=s=>root.querySelector(s);
  root.className='mentor-planner';
  root.innerHTML=`<div class="mentor-viewer">${header}
   <div class="mentor-modebar"><div class="mentor-modes" role="group" aria-label="地圖版本"><button type="button" data-mapmode="terrain" aria-pressed="true">${I('map')} 重繪地形圖</button><button type="button" data-mapmode="route" aria-pressed="false">${I('list')} 拜訪次序</button></div><details class="mentor-reference"><summary>參考資料</summary><button type="button" data-mapmode="original" aria-pressed="false">${I('image')} 查看攻略原圖</button></details><button type="button" data-expand aria-expanded="false">${I('expand')} 全螢幕</button></div>
   <div class="mentor-geo-panel mentor-map-layout"><div class="mg-pane"></div><aside class="mg-transit-reader" aria-label="交通接駁詳情" hidden></aside></div>
   <div class="mentor-route-panel" hidden><div class="mentor-origin"><a href="#/maps?region=grenia&amp;layer=quest&amp;mark=sand-clock-start">${I('hourglass')} 砂時鐘起點：拉蘭王宮</a>${I('arrow')}<button type="button" data-bookend="end" class="mentor-destination" title="查看最後一站"></button></div>
    <div class="mentor-route-port" tabindex="0" role="region" aria-label="本站重繪分站圖，按站號查看導師"></div>
    <div class="mentor-maptools"><span>本站重繪 · 連線是拜訪次序，並非步行線。</span><div role="group" aria-label="路線圖縮放"><button type="button" data-route-scale="minus" aria-label="縮細路線圖">−</button><button type="button" data-route-scale="plus" aria-label="放大路線圖">＋</button><button type="button" data-route-scale="fit">適合闊度</button></div></div></div>
   <div class="mentor-archive-panel mentor-map-layout" hidden><figure class="mentor-figure"><div class="mentor-mapbar"><div class="mentor-tabs" role="group" aria-label="選擇原圖">${Object.entries(plates).map(([key,p])=>`<button type="button" data-plate="${key}">${p.label}</button>`).join('')}</div></div>
    <div class="mentor-viewport" tabindex="0" role="region" aria-label="技能師原圖；按人物框選站，可用方向鍵捲動"><div class="mentor-canvas"><img class="mentor-map-img" draggable="false" alt=""><div class="mentor-hotspots"></div></div></div>
    <div class="mentor-maptools"><span>${I('pin')} 按人物圖框查看位置</span><div role="group" aria-label="地圖縮放"><button data-scale="minus" aria-label="縮細地圖">−</button><button data-scale="plus" aria-label="放大地圖">＋</button><button data-scale="fit">全圖</button></div></div>
    <figcaption>小秉原圖 · 按人物圖框可在圖外查看放大說明。<a class="mentor-original" target="_blank" rel="noopener">開原圖 ${I('external')}</a></figcaption></figure></div>
    <div class="mentor-strip"><label for="mentor-jump">跳站<select id="mentor-jump" aria-label="跳到行程中的一站"></select></label><span class="mentor-striptime"></span><button type="button" data-info aria-expanded="false" aria-controls="mentor-info">本站詳情 ${I('chevron')}</button></div>
    <section class="mentor-sheet" hidden id="mentor-info" aria-label="所選技能師"><button type="button" class="mentor-dismiss" data-dismiss aria-label="收起本站詳情">${I('close')}</button><div class="mentor-station"></div>
     <div class="mentor-turn"><button type="button" data-nav="-1">上一站</button><button type="button" data-resume hidden></button><button type="button" data-nav="1">下一站 ${I('arrow')}</button></div></section></div>
   <dialog class="mentor-lightbox" aria-label="全螢幕二轉建議路線"></dialog>
   <details class="mentor-index"><summary><span>${I('list')} 逐站文字清單</span><span class="mentor-count"></span></summary>
   <p>首十八站可按遊戲日夜調整，最後才與目標導師交談。限時為遊戲內七日；船期及步行時間未經實測，此路線不保證最快。</p>
   <label class="mentor-arrival">預計幾時到初始島？<select id="mentor-arrival" data-arrival>${times()}</select></label>
   <div class="mentor-legs"></div><p><a href="LifeStorm2-二轉行程核對.md" download>下載十九條行程核對表（Markdown）</a></p></details>
   <div class="mentor-foot"><span>原圖：${source('dock')}　人物與日夜：${source('kimo')}　對讀：${source('wind')}</span><span>拜訪進度只會儲存在目前的瀏覽器。</span></div><div class="sr mentor-live" role="status"></div>`;
  const viewport=$('.mentor-viewport'),canvas=$('.mentor-canvas'),img=$('.mentor-map-img');
  const viewer=$('.mentor-viewer'),lightbox=$('.mentor-lightbox'),expand=$('[data-expand]'),sheet=$('.mentor-sheet');
  let mode=['route','original'].includes(params.get('view'))?params.get('view'):'terrain',oldOverflow='',disposed=false;
  const state=()=>({legs,order,active,goal,done});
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
   mode=next;viewer.dataset.mode=next;$('.mentor-reference summary').textContent=next==='original'?'攻略原圖':'參考資料';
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
  function drawIndex(){
   $('.mentor-count').textContent=count();
   $('.mentor-destination').textContent='第 19 站：'+stops[goal].skill;
   $('#mentor-jump').innerHTML=order.map((id,i)=>`<option value="${id}" ${id===active?'selected':''}>${pad(i+1)}　${stops[id].skill} · ${name(id)}${done.has(id)?'（已訪）':''}</option>`).join('');
   $('.mentor-striptime').textContent=when(active);
   $('.mentor-legs').innerHTML=legs.map(([label,ids,key])=>`<section><h3>${label}</h3><ol start="${order.indexOf(ids[0])+1}">${ids.map(id=>`<li><button type="button" data-stop="${id}" ${active===id?'aria-current="step"':''}><span class="mentor-num">${pad(order.indexOf(id)+1)}</span><span>${stops[id].skill}<small>${name(id)}</small></span><span class="mentor-tag">${done.has(id)?'已訪':id===goal?'終點':when(id)==='只限日間'?'日間':''}</span></button></li>`).join('')}</ol><p class="mentor-leg-note">${legNote(key,goal,arrival,legs)}</p></section>`).join('');
  }
  function drawSheet(){
   const s=stops[active],n=order.indexOf(active)+1;
   const leg=legs.find(([,ids])=>ids.includes(active)),connection=transit.byStop[active];
   const g=mode==='terrain'?geo.note(plate,active):null;
   const portraits=active==='mage'?[['tamasii','日'],['rabendoru','夜']]:active==='fire'?[['papihito','日'],['papiryu','夜']]:[[s.pic,'']];
   $('.mentor-station').innerHTML=`<div class="mentor-stationhead"><span>第 <b>${pad(n)}</b> / 19 站</span><button type="button" data-end ${active===goal?'disabled':''}>${I('flag')} 終點：${stops[goal].skill}</button></div>
    <div class="mentor-identity"><div class="mentor-portraits">${portraits.map(([file,t])=>`<span><img src="${art}${file}.gif" alt="${name(active)}${t?t+'間形態':''}">${t?`<small>${t}</small>`:''}</span>`).join('')}</div>
    <div><h3>${s.skill}</h3><p>${name(active)}</p></div></div>
    ${g?`<div class="mg-reading-anchor"><small>圖上標記 · ${g.kind}</small><b>${g.label}</b><span>東 ${g.xy[0]}　南 ${g.xy[1]}</span><p>${g.text}</p>${['mage','ferry'].includes(active)?`<button type="button" data-other-shore>${I('swap')} ${plate==='mainland'?'查看初始島':'查看大陸'}${active==='mage'?(plate==='mainland'?'小屋':'傳送位置記錄'):'碼頭'}</button>`:''}</div>`:''}
    <div class="mentor-place">${I('pin')}<div><b>${s.place}</b><span>${s.coords}</span></div></div>
    <p class="mentor-time">${when(active)}</p><p class="mentor-tip">${s.tip}</p>
    <div class="mentor-leg-reading"><b>本段行程</b>${leg[2]==='island'?`<label class="mentor-arrival">預計到島時段<select data-arrival>${times()}</select></label>`:''}<p>${legNote(leg[2],goal,arrival,legs)}</p>${connection?`<button type="button" data-show-link="${connection}">⇄ 地圖：${transit.routes[connection].name}</button>`:''}</div>
    ${s.link?`<a class="mentor-floor" href="${s.link[0]}">${I('map')} ${s.link[1]}</a>`:''}
    ${s.variants?`<details class="mentor-variants"><summary>備註：位置與時段來源</summary><dl>${s.variants.map(([k,v])=>`<div><dt>${source(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></details>`:''}
    ${active===goal?`<p class="mentor-finalnote">${done.has(goal)&&done.size<19?'這位導師已標記為已拜訪。如已在遊戲中交談，更改目標不會重置任務。':done.size===19?'已記錄十九站；實際進度以遊戲內砂時鐘為準。':'確認砂時鐘已記錄其餘十八位導師後，再與這位導師交談。'}</p>`:''}
    <label class="mentor-check"><input type="checkbox" ${done.has(active)?'checked':''}> 已拜訪${name(active)}</label>`;
   $('[data-nav="-1"]').disabled=n===1;
   const resumeId=order.find(id=>!done.has(id)&&id!==active),resume=n===19&&Boolean(resumeId);
   $('[data-nav="1"]').hidden=resume;$('[data-nav="1"]').disabled=n===19;
   $('[data-resume]').hidden=!resume;
   if(resume)$('[data-resume]').innerHTML=`去第 ${pad(order.indexOf(resumeId)+1)} 站${done.size?'繼續':'開始'} ${I('arrow')}`;
   $('.mentor-live').textContent=`第 ${n} 站，${s.skill}，${name(active)}。終點：${stops[goal].skill}。${count()}。`;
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
   $('.mentor-original').href=img.src;canvas.style.aspectRatio=p.w+' / '+p.h;
   root.querySelectorAll('[data-plate]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plate===plate)));
   $('.mentor-hotspots').innerHTML=Object.entries(p.boxes).map(([id,[x,y,w,h]])=>`<button type="button" data-hot="${id}" aria-pressed="${id===active}" aria-label="${stops[id].skill}：${name(id)}，第 ${order.indexOf(id)+1} 站" title="${stops[id].skill} · ${name(id)}" style="left:${100*x/p.w}%;top:${100*y/p.h}%;width:${100*w/p.w}%;height:${100*h/p.h}%"><span>${pad(order.indexOf(id)+1)}</span></button>`).join('');
  }
  function visit(id,explicitPlate,keepView=false){
   geo.closeTransit();
   active=id;plate=explicitPlate??(id!=='ferry'&&plates[plate].boxes[id]?plate:homePlate(id));
   drawSheet();drawIndex();drawMap();chart.update(state(),!keepView);if(mode==='terrain')geo.update(state(),plate,!keepView);if(!keepView)center();if(mode!=='route')sheet.scrollTop=0;save();
  }
  $('#mentor-goal').value=goal;$('#mentor-arrival').value=arrival;
  root.addEventListener('change',e=>{
   if(e.target.id==='mentor-goal'){goal=e.target.value;legs=itinerary(goal,arrival);order=legs.flatMap(([,ids])=>ids);info(false);visit(goal,homePlate(goal));}
   else if(e.target.hasAttribute('data-arrival')){const inSheet=e.target.id!=='mentor-arrival';arrival=e.target.value;legs=itinerary(goal,arrival);order=legs.flatMap(([,ids])=>ids);$('#mentor-arrival').value=arrival;visit(active,plate);if(inSheet)$('.mentor-sheet [data-arrival]').focus({preventScroll:true});}
   else if(e.target.id==='mentor-jump'){visit(e.target.value);info(true);}
   else if(e.target.matches('.mentor-check input')){e.target.checked?done.add(active):done.delete(active);drawSheet();drawIndex();chart.update(state());if(mode==='terrain')geo.update(state(),plate);save();$('.mentor-check input').focus({preventScroll:true});}
  });
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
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
  viewMode(mode);visit(active,plate);
  if(mode==='terrain'&&Object.hasOwn(transit.routes,params.get('connection'))){const id=params.get('connection');geo.openLink(id,params.get('side')==='1'&&transit.routes[id].nodes[1].xy?1:0);}
  const resize=new ResizeObserver(center);resize.observe(viewport,{box:'border-box'});
  return {destroy(){disposed=true;resize.disconnect();chart.destroy();geo.destroy();document.removeEventListener('fullscreenchange',nativeChange);if(lightbox.open){lightbox.close();restore();}}};
 }
 window.LS2MentorPlanner={mount};
})();
