'use strict';
window.mountLS2TimeCastle=function(root, params, updateURL){
 const {phases,entrances,source,directions,clockNotes}=window.LS2TimeCastle;
 const {dial,entrances:windows,columns,first,rooms,within}=window.LS2CastleClock;
 const legacy=window.LS2TimeCastleIndoor?.first;
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
 const lamps={blue:'藍燈',red:'紅燈'},dirs={E:'東',W:'西',N:'北',S:'南'},chambers={horn:'角',blade:'刃'};
 const img=(name,cls)=>`<img class="${cls}" src="assets/timecastle/${name}.gif" alt="" width="76" height="45" draggable="false">`;
 const label=(p)=>`東 ${p[0]} · 南 ${p[1]}`;
 const key=p=>p.join(',');
 const dataURL='assets/timecastle/reconstruction.json';
 const layers={mix:'疊合',old:'舊底圖',recorded:'實地紀錄'};
 const entrancePlate='assets/timecastle/entrances-guide.png';
 const platePositions={jungle:[116,397],village:[435,397],island:[116,641],snow:[435,641]};
 const ids={1:1626,2:1627}, size={1:100,2:60};
 const unset='去向未確認';
 const read=p=>{
  const oldPhase=phases.find(r=>r.id===p.get('phase'))??phases[0];
  const timeId=p.has('time')&&/^\d{1,2}$/.test(p.get('time'))?Number(p.get('time')):2;
  const xy=/^\d{1,2},\d{1,2}$/.test(p.get('point')??'')?p.get('point').split(',').map(Number):null;
  const legacyLink=(p.has('phase')||p.has('lamp'))&&!['floor','time','point'].some(k=>p.has(k));
  const routeOpen=p.has('guide')?p.get('guide')==='directions':legacyLink;
  return {floor:p.get('floor')==='2'?2:1,layer:Object.hasOwn(layers,p.get('layer'))?p.get('layer'):'mix',time:dial[timeId]?.id??2,
   selected:xy,routeOpen,phase:oldPhase,lamp:Object.hasOwn(lamps,p.get('lamp'))?p.get('lamp'):oldPhase.ghost[1]};
 };
 let state=read(params),reconstruction=null,mapStatus='loading',serial=0;
 const $=s=>root.querySelector(s);
 function clock(n){
  const m=dial[n],fill='tc-dial-'+(++serial),clip=fill+'-clip',shape='M2 21A20 20 0 0 1 42 21Z';
  const x=m.x,y=m.body==='sun'?(x<7||x>39?19:x<18||x>27?11:8):(x<7||x>40?19:x<18||x>30?12:8);
  const rays=m.body==='sun'?Array.from({length:8},(_,i)=>`<path d="M${x} ${y-4.1}v-2" transform="rotate(${45*i} ${x} ${y})"/>`).join(''):'';
  const body=m.body==='sun'?`<g stroke="#8b6925" stroke-width=".9"><circle cx="${x}" cy="${y}" r="3.5" fill="#f8cf62"/>${rays}</g>`:
   m.body==='moon'?`<path transform="translate(${x},${y})" d="M2.7 -4A4.8 4.8 0 1 0 2.7 4A4.3 4.3 0 0 1 2.7 -4Z" fill="#ffdd87"/>`:'';
  return `<svg class="tc-dial" viewBox="0 0 44 23" aria-hidden="true" focusable="false"><defs><linearGradient id="${fill}"><stop stop-color="${m.start}"/><stop offset="1" stop-color="${m.end}"/></linearGradient><clipPath id="${clip}"><path d="${shape}"/></clipPath></defs><path d="${shape}" fill="url(#${fill})"/><g clip-path="url(#${clip})">${body}</g><path d="${shape}" fill="none" stroke="#27302e" stroke-width="1.8"/></svg>`;
 }
 const windowLabel=(a,b)=>`<span class="tc-window" aria-label="${e(dial[a].label)}至${e(dial[b].label)}"><span class="tc-window-end">${clock(a)}<span>${e(dial[a].label)}</span></span>${icon('arrow')}<span class="tc-window-end">${clock(b)}<span>${e(dial[b].label)}</span></span>`;
 const clockStepper=(scope,labelName,id)=>`
  <div class="tc-clock-stepper" data-sky-scope="${scope}" role="group" aria-label="切換${labelName}">
   <button type="button" data-time-step="-1" aria-label="上一個${labelName}">${icon('arrow')}</button>
   <div class="tc-clock-display"><span class="tc-main-dial" aria-hidden="true"></span>
    <output id="${id}" aria-live="polite" aria-atomic="true"></output></div>
   <button type="button" data-time-step="1" aria-label="下一個${labelName}">${icon('arrow')}</button>
  </div>`;
 root.innerHTML=`
  <section class="tc-workbench" aria-label="時空城互動樓層圖">
   <div class="tc-timebar">
    <div class="tc-time-label"><h2>時段與座標</h2><p>用左右箭頭切換遊戲時段；未換算成鐘點。</p></div>
    <div class="tc-time-controls">${clockStepper('coordinates','遊戲時段','tc-sky-label')}</div>
   </div>
   <div class="tc-board">
    <div class="tc-map-wrap">
     <div class="tc-mapbar">
      <div class="tc-switch" role="group" aria-label="選擇樓層">${[1,2].map(n=>`<button type="button" data-floor="${n}">${n}F</button>`).join('')}</div>
      <div class="tc-switch" role="group" aria-label="顯示地圖圖層">${Object.entries(layers).map(([k,v])=>`<button type="button" data-layer-choice="${k}">${v}</button>`).join('')}</div>
     </div>
     <div id="tc-map-picture" class="tc-map-picture"></div>
     <div class="tc-map-footer"><output id="tc-coord">移動游標或輕點地圖查看座標</output><span>東向右 · 南向下</span></div>
     <p id="tc-coverage" class="tc-coverage"></p>
     <ul class="tc-map-key" aria-label="地圖圖例">
      <li><i data-key="ground"></i>舊檔地形／物件</li><li><i data-key="walk"></i>候選可走</li><li><i data-key="blocked"></i>阻擋</li>
      <li><i data-key="room"></i>房間傳送點</li><li id="tc-window-key"><i data-key="window"></i>符合時段（虛圈為起訖）</li><li><i data-key="portal"></i>第一層傳送表</li><li><i data-key="flag"></i>有觸發紀錄</li>
     </ul>
    </div>
    <aside class="tc-inspector" aria-label="時段與傳送點資料">
     <section class="tc-entry" aria-label="地面入口">
      <div id="tc-entry"></div>
      <details class="tc-entrance-reference"><summary>查看全部入口時段</summary>
       <dl class="tc-entry-table">${windows.map(([k,a,b])=>`<div><dt><strong>${e(entrances[k].name)}</strong> <span>${label(entrances[k].xy)}</span></dt><dd>${windowLabel(a,b)}</dd></div>`).join('')}</dl>
       <p>交界時請核對入口是否出現。</p>
      </details>
     </section>
     <div id="tc-coordinate-guide">
      <section id="tc-point-info" class="tc-point-info" aria-label="所選座標"></section>
      <div id="tc-picker"></div>
      <details class="tc-direction-guide" id="tc-route"${state.routeOpen?' open':''}>
       <summary>魔法陣與第三層</summary>
       <p class="tc-route-help">燈色用來辨認通往第二層的魔法陣。已到第二層後，請按時段查往第三層的走法。</p>
       <div class="tc-time-controls">
        ${clockStepper('directions','路線天空圖樣','tc-direction-sky-label')}
        <label class="tc-lamp-choice" for="tc-lamp">進入第二層時的燈色
         <select id="tc-lamp">${Object.entries(lamps).reverse().map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
        </label>
       </div>
       <section id="tc-result" aria-label="魔法陣方向與燈色"></section>
      </details>
     </div>
    </aside>
   </div>
  </section>
  <div class="tc-reference">
   <details class="tc-sources"><summary>備註：資料來源與版本差異</summary>
    <p>地面入口截圖與時段、第一層八組座標對照，以及兩層的房間時段，取自使用者提供的四幅攻略圖。第一層傳送表只有八欄；沒有對應欄的時段不套用相鄰欄。房間表只列時段，未寫目的地。</p>
    <p>樓層圖按 2019 年 Reader 舊檔重繪；已核對格位的地形及物件編號與舊檔吻合。空白不代表可以通行；有觸發紀錄不等於已確認傳送去向。</p>
    <p>「魔法陣與第三層」用的是另一組天空圖樣，與座標表的時鐘圖案未逐項對照。兩組時段可獨立切換。</p>
    <p><a href="${e(source)}" target="_blank" rel="noopener noreferrer">精靈聯盟時空城攻略 ${icon('external')}</a> ·
    <a href="${e(clockNotes)}" target="_blank" rel="noopener noreferrer">遊戲時鐘記錄 ${icon('external')}</a> ·
    <a href="LifeStorm2-時空城轉場查核.md" download>下載核對記錄</a></p>
    <details><summary>查看原方向圖與第一層等距底圖</summary>
     <p>方向圖與重建底圖不表示步行路線。</p>
     <div class="tc-archive"><a href="${e(directions)}" target="_blank" rel="noopener noreferrer"><img src="assets/timecastle/direction.gif" alt="原攻略的第一層方向圖" loading="lazy"></a>
     ${legacy?`<img src="${e(legacy.src)}" width="${legacy.width}" height="${legacy.height}" alt="第一層舊版等距底圖" loading="lazy">`:''}</div>
    </details>
   </details>
  </div>`;
 const region=$('#tc-map-picture'),coord=$('#tc-coord'),summary=$('#tc-point-info'),picker=$('#tc-picker');
 function collect(){
  const m=new Map();
  const get=xy=>{const k=key(xy);if(!m.has(k))m.set(k,{xy});return m.get(k);};
  if(state.floor===1)for(const [xy,targets] of first)get(xy).targets=targets;
  for(const [xy,times] of rooms[state.floor])get(xy).times=times;
  for(const xy of reconstruction?.[ids[state.floor]]?.flags??[])get(xy).flag=true;
  return m;
 }
 let points=new Map();
 const kind=p=>p.targets?'portal':p.times?'room':'flag';
 const pointName=p=>p.targets?'第一層傳送點':p.times?'房間傳送點':'觸發點';
 const listedTime=()=>columns.indexOf(state.time);
 function renderClock(){
  const t=dial[state.time];
  $('[data-sky-scope=coordinates] .tc-main-dial').innerHTML=clock(t.id);
  $('#tc-sky-label').textContent=t.label;
 }
 function renderEntry(){
  const current=windows.filter(([,a,b])=>within(state.time,a,b));
  // The scan uses a bright transitional sky at the snow/jungle boundary.
  if(state.time===14)current.push(windows[0]);
  const entryHtml=current.map(([k])=>`<li><strong>${e(entrances[k].name)}</strong><span>${label(entrances[k].xy)}</span></li>`).join('');
  const photos=current.map(([k])=>{
   const [x,y]=platePositions[k],name=e(entrances[k].name);
   return `<figure><a class="tc-entry-shot" href="${entrancePlate}" target="_blank" rel="noopener noreferrer" style="--tc-shot-x:${-x/8.1}%;--tc-shot-y:${-y/10}%" aria-label="查看${name}的入口攻略原圖">
    <img src="${entrancePlate}" width="810" height="1000" loading="lazy" alt="${name}的時空城入口截圖"></a>
    <figcaption>${current.length>1?name+' · ':''}舊攻略截圖</figcaption></figure>`;
  }).join('');
  $('#tc-entry').innerHTML=`<h2>${current.length>1?'地面入口交界':'地面入口'}</h2><ul>${entryHtml}</ul>${current.length>1?'<p>交界的精確切換時間未確認。</p>':''}
   <div class="tc-entry-photos">${photos}</div>`;
 }
 const runPath=rows=>rows.map(([x,y,n])=>`M${x} ${y}h${n}v1h-${n}z`).join('');
 function paintLayer(pieces,layer){
  return `<g class="tc-layer tc-layer-${layer}" aria-hidden="true">${Object.entries(pieces??{}).map(([type,rows])=>`<path class="tc-tile-${type}" d="${runPath(rows)}"/>`).join('')}</g>`;
 }
 function drawMap(){
  points=collect();
  const s=size[state.floor],m=reconstruction?.[ids[state.floor]];
  const lines=Array.from({length:s/10+1},(_,i)=>`M${i*10} 0V${s}M0 ${i*10}H${s}`).join('');
  const numbers=Array.from({length:s/10+1},(_,i)=>{
   const k=i*10;return `<text x="${k}" y="-1.7" text-anchor="middle">${k}</text><text x="-1.5" y="${k}" dominant-baseline="middle" text-anchor="end">${k}</text>`;
  }).join('');
  const markers=[...points.values()].map(p=>{
   const [x,y]=p.xy, r=s===100?1.45:1.03, type=kind(p), isFlag=p.flag;
   const shape=type==='room'?`<circle r="${r}"/>`:type==='portal'?`<rect x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" rx=".3"/>`:`<path d="M0 ${-r*1.3}L${r*1.3} 0 0 ${r*1.3} ${-r*1.3} 0Z"/>`;
   return `<g class="tc-marker" data-kind="${type}" data-point="${key(p.xy)}" tabindex="0" role="button" aria-pressed="false" aria-label="${e(pointName(p))}，${label(p.xy)}" transform="translate(${x+.5} ${y+.5})">
    <title>${pointName(p)} · ${label(p.xy)}${isFlag?' · 有觸發紀錄':''}</title><circle class="tc-hit" r="${r*2.1}"/><circle class="tc-pin-ring" r="${r*1.8}"/>${shape}${isFlag&&type!=='flag'?`<circle class="tc-flag-badge" cx="${r}" cy="${-r}" r="${r*.57}"/>`:''}</g>`;
  }).join('');
  region.innerHTML=`<svg id="tc-floor-map" role="group" aria-label="時空城 ${state.floor}F 地圖，東向右、南向下" viewBox="-7 -6 ${s+10} ${s+9}" data-floor-size="${s}">
   <rect class="tc-map-ground" width="${s}" height="${s}"/>${paintLayer(m?.legacy,'old')}${paintLayer(m?.observed,'recorded')}
   <path class="tc-map-grid" d="${lines}"/><g class="tc-map-axis" aria-hidden="true">${numbers}</g>
   <g class="tc-markers">${markers}</g></svg>`;
  const count=type=>(m?.observed?.[type]??[]).reduce((n,r)=>n+r[2],0);
  const observed=count('walk')+count('blocked')+count('conflict');
  $('#tc-coverage').textContent=m?`圖號 ${ids[state.floor]} · ${s} × ${s} 格 · 已觀察 ${observed.toLocaleString('en')} 格（${(observed*100/(s*s)).toFixed(1)}%），其中 ${count('blocked')} 格為阻擋。`:
   mapStatus==='loading'?'正在載入地圖。':'未能載入地形圖層；攻略座標仍可查閱。';
  coord.textContent='移動游標或輕點地圖查看座標';
 }
 function paintPicker(){
  const group=(title,rows)=>rows.length?`<details class="tc-point-list"><summary>${title} <span>${rows.length} 個</span></summary>
    <div class="tc-point-options">${rows.map(p=>`<button type="button" data-point="${key(p.xy)}" aria-pressed="false">${label(p.xy)}</button>`).join('')}</div></details>`:'';
  const list=[...points.values()];
  picker.innerHTML=group('第一層傳送表',list.filter(p=>p.targets))+group('房間傳送點',list.filter(p=>p.times))+group('其他觸發點',list.filter(p=>p.flag&&!p.targets&&!p.times));
 }
 function paintPoint(){
  const p=state.selected&&points.get(key(state.selected));
  for(const el of root.querySelectorAll('[data-point]')){
   el.setAttribute('aria-pressed',String(Boolean(p&&el.dataset.point===key(p.xy))));
   if(!el.classList.contains('tc-marker'))continue;
   const pin=points.get(el.dataset.point), match=pin.times?.find(([a,b])=>within(state.time,a,b));
   const windowState=match?(match.includes(state.time)?'boundary':'within'):'';
   el.dataset.window=windowState;
   el.setAttribute('aria-label',`${pointName(pin)}，${label(pin.xy)}${windowState==='boundary'?'，所列時段的起訖':windowState==='within'?'，符合房間時段':''}`);
  }
  if(!p){
   summary.innerHTML='<h2>查看傳送點</h2><p>選擇地圖上的標記，或從下方座標清單查看座標、時段和去向。</p>';
   return;
  }
  const col=listedTime(),active=p.times?.find(([a,b])=>within(state.time,a,b));
  const boundary=active?.includes(state.time);
  summary.innerHTML=`<h2>${pointName(p)}</h2><p class="tc-selected-xy">${label(p.xy)}</p>
   <p class="tc-verification">現行去向未確認。${p.flag?'此處有觸發紀錄。':''}</p>
   ${p.targets?`<div class="tc-point-fact">${col>=0?`<p>舊表目的地：<b>${label(p.targets[col])}</b></p>`:
    '<p>所選時段在舊表沒有對應欄位。</p><small>請選對照表列出的時段；不套用相鄰欄。</small>'}
    <details class="tc-destinations"><summary>查看八個時段</summary><ul>${columns.map((t,i)=>`<li><button type="button" data-clock="${t}">${clock(t)} ${e(dial[t].label)}</button><span>${label(p.targets[i])}</span></li>`).join('')}</ul></details></div>`:''}
   ${p.times?`<div class="tc-point-fact"><strong>房間傳送時段</strong>
    <p class="tc-time-status">${!active?'所選時段不在圖表列出的範圍內。':boundary?'所選圖案是時段的起點或終點；實際切換點未確認。':'所選時段在圖表列出的範圍內。'}</p>
    <ul class="tc-window-list">${p.times.map(([a,b])=>`<li data-active="${within(state.time,a,b)}">${windowLabel(a,b)}</li>`).join('')}</ul>
    <small>圖表未列房間的傳送去向。</small></div>`:''}`;
 }
 const route=p=>p?`打破${dirs[p[0]]}方狂氣之壁 → ${dirs[p[1]]}方魔法陣`:'<span class="tc-unrecorded">去向未確認</span>';
 function renderDirections(){
  const {phase,lamp}=state, matches=phase.ghost[1]===lamp;
  $('[data-sky-scope=directions] .tc-main-dial').innerHTML=img(phase.id,'tc-sky');
  $('#tc-direction-sky-label').textContent=phase.label;
  $('#tc-lamp').value=lamp;
  $('#tc-result').innerHTML=`<p class="tc-phase-entry">此路線時段記載的地面入口：${e(entrances[phase.entrance].name)}（${label(entrances[phase.entrance].xy)}）</p>
   <ol class="tc-stages">
   <li><span class="tc-icon">${icon('map')}</span><div><h3>第一層魔法陣</h3><dl>
    <div><dt>角</dt><dd>${phase.horn?dirs[phase.horn]+'方魔法陣':unset}</dd></div><div><dt>刃</dt><dd>${phase.blade?dirs[phase.blade]+'方魔法陣':unset}</dd></div></dl></div></li>
   <li data-gate-state="${matches?'matched':'unknown'}"><span class="tc-icon">${icon('cave')}</span><div><h3>前往第二層 · 鬼與魔之間</h3>
    <p>從「${chambers[phase.ghost[0]]}」進入${lamps[phase.ghost[1]]}魔法陣。</p>
    ${matches?'':`<p class="tc-unrecorded">所選${lamps[lamp]}在此時段的去向未確認。</p>`}</div></li>
   <li><span class="tc-icon">${icon('flag')}</span><div><h3>已到第二層後</h3><dl><div><dt>夢幻之間 · 第三層</dt><dd>${route(phase.dream)}</dd></div>
    <div><dt>命珠之間</dt><dd>${route(phase.pearl)}</dd></div></dl></div></li></ol>
   <p class="tc-direction-note">沒有資料顯示燈色本身會改變第三層走法。請按遊戲畫面另選路線天空圖樣，不套用上方的時段；攻略方向尚未對應到圖上座標。</p>`;
 }
 function renderLayer(){
  region.dataset.layer=state.layer;
  for(const b of root.querySelectorAll('[data-layer-choice]'))b.setAttribute('aria-pressed',String(state.layer===b.dataset.layerChoice));
  for(const b of root.querySelectorAll('[data-floor]'))b.setAttribute('aria-pressed',String(state.floor===Number(b.dataset.floor)));
 }
 function sync(){
  const query=new URLSearchParams({floor:state.floor,time:state.time,layer:state.layer});
  if(state.selected)query.set('point',key(state.selected));
  if(state.routeOpen)query.set('guide','directions');
  if(state.routeOpen||params.has('phase')||state.phase!==phases[0]||state.lamp!==phases[0].ghost[1]){
   query.set('phase',state.phase.id);query.set('lamp',state.lamp);
  }
  updateURL(query);
 }
 function setTime(n){state.time=n;renderClock();renderEntry();paintPoint();sync();}
 function stepTime(scope,delta){
  const wrap=(i,total)=>(i+delta+total)%total;
  if(scope==='coordinates'){setTime(wrap(state.time,dial.length));return;}
  state.phase=phases[wrap(phases.indexOf(state.phase),phases.length)];
  renderDirections();sync();
 }
 function refresh(){drawMap();paintPicker();renderLayer();paintPoint();}
 function select(k){
  const p=points.get(k);if(!p)return;
  state.selected=p.xy;
  paintPoint();
  sync();
 }
 root.addEventListener('click',event=>{
  const button=event.target.closest('[data-floor],[data-layer-choice],[data-time-step],[data-point],[data-clock]');
  if(!button)return;
  if(button.hasAttribute('data-floor')){
   const n=Number(button.dataset.floor);if(n!==state.floor){state.floor=n;state.selected=null;refresh();sync();}
  }else if(button.hasAttribute('data-layer-choice')){state.layer=button.dataset.layerChoice;renderLayer();sync();}
  else if(button.hasAttribute('data-time-step'))stepTime(button.closest('[data-sky-scope]').dataset.skyScope,Number(button.dataset.timeStep));
  else if(button.hasAttribute('data-clock')){
   const n=Number(button.dataset.clock);setTime(n);
   $('.tc-destinations').open=true;
   root.querySelector(`[data-clock="${n}"]`)?.focus({preventScroll:true});
  }else select(button.dataset.point);
 });
 for(const stepper of root.querySelectorAll('.tc-clock-stepper'))stepper.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  stepTime(stepper.dataset.skyScope,event.key==='ArrowLeft'?-1:1);
 });
 $('#tc-route').addEventListener('toggle',event=>{
  if(state.routeOpen===event.target.open)return;
  state.routeOpen=event.target.open;sync();
 });
 root.addEventListener('error',event=>{
  if(!event.target.matches?.('.tc-entry-shot img'))return;
  event.target.closest('figure').hidden=true;
 },true);
 region.addEventListener('keydown',event=>{
  const p=event.target.closest('[data-point]');
  if(!p||!['Enter',' '].includes(event.key))return;
  event.preventDefault();select(p.dataset.point);
 });
 root.addEventListener('change',event=>{
  const target=event.target;
  if(target.id==='tc-lamp'){
   state.lamp=target.value;
   renderDirections();sync();
  }
 });
 function readCoord(event){
  const svg=region.querySelector('svg'),matrix=svg?.getScreenCTM();
  if(!matrix)return;
  const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;
  const q=p.matrixTransform(matrix.inverse()),x=Math.floor(q.x),y=Math.floor(q.y),s=size[state.floor];
  if(x>=0&&x<s&&y>=0&&y<s)coord.textContent=label([x,y]);
 }
 region.addEventListener('pointermove',readCoord);
 region.addEventListener('pointerdown',readCoord);
 refresh();renderClock();renderEntry();renderDirections();
 fetch(new URL(dataURL,document.baseURI)).then(response=>{if(!response.ok)throw Error('Map asset unavailable');return response.json();}).then(m=>{
  if(!root.isConnected)return;
  reconstruction=m;mapStatus='ready';refresh();
 }).catch(()=>{if(root.isConnected){mapStatus='error';refresh();}});
};
