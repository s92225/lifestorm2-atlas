'use strict';
window.mountLS2TimeCastle=function(root, params, updateURL){
 const {dial,skyOrder,sites,entrances:windows,columns,first,rooms,roomAreas,periods,periodAt,within,firstTarget,roomTiming,nextRoomWindow}=window.LS2CastleClock;
 const legacy=window.LS2TimeCastleIndoor?.first;
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
 const label=(p)=>`東 ${p[0]} · 南 ${p[1]}`;
 const key=p=>p.join(',');
 const dataURL='assets/timecastle/reconstruction.json';
 const layers={mix:'疊合',old:'舊底圖',recorded:'實地紀錄'};
 const entrancePlate='assets/timecastle/entrances-guide.png';
 const platePositions={jungle:[116,397],village:[435,397],island:[116,641],snow:[435,641]};
 const ids={1:1626,2:1627}, size={1:100,2:60};
 const floors={1:'二樓',2:'三樓'};
 const steps=[['1F','樓內傳送'],['1F → 2F','上二樓'],['2F → 3F','上三樓']];
 const read=p=>{
  const floor=p.get('floor')==='2'?2:1;
  const timeId=/^\d{1,2}$/.test(p.get('time'))?Number(p.get('time')):null;
  const slot=/^[1-9]\d?$/.test(p.get('period'))?periods[floor][Number(p.get('period'))-1]:null;
  const xy=/^\d{1,2},\d{1,2}$/.test(p.get('point')??'')?p.get('point').split(',').map(Number):null;
  const portal=floor===1&&xy&&first.some(([start])=>key(start)===key(xy));
  return {floor,layer:Object.hasOwn(layers,p.get('layer'))?p.get('layer'):'mix',time:slot?.start??dial[timeId]?.id??2,
   interval:!portal&&!!(slot||!dial[timeId]),selected:xy};
 };
 let state=read(params),reconstruction=null,mapStatus='loading',serial=0;
 const period=()=>state.interval?periods[state.floor][periodAt(state.floor,state.time)]:null;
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
 root.innerHTML=`
  <section class="tc-workbench" aria-label="時空城互動樓層圖">
   <div class="tc-timebar">
    <div class="tc-time-label"><h2 id="tc-period-title"></h2><p id="tc-period-help"></p></div>
    <div class="tc-time-controls">
     <div class="tc-switch" role="group" aria-label="時鐘對照方式">
      <button type="button" data-clock-mode="period">上樓時段</button>
      <button type="button" data-clock-mode="sky">單一圖示</button>
     </div>
     <div class="tc-clock-stepper" role="group" aria-label="切換遊戲時段">
      <button type="button" data-time-step="-1" aria-label="上一個遊戲時段">${icon('arrow')}</button>
      <div class="tc-clock-display"><span class="tc-main-dial" aria-hidden="true"></span>
       <output id="tc-sky-label" aria-live="polite" aria-atomic="true"></output></div>
      <button type="button" data-time-step="1" aria-label="下一個遊戲時段">${icon('arrow')}</button>
     </div>
    </div>
   </div>
   <ol class="tc-steps" aria-label="時空城傳送順序">
    ${steps.map(([level,action],i)=>`<li><span class="tc-step-no">${i+1}</span><span><strong>${action}</strong><small>${level}</small></span></li>`).join('')}
   </ol>
   <div class="tc-board">
    <div class="tc-map-wrap">
     <div class="tc-mapbar">
      <div class="tc-switch" role="group" aria-label="選擇樓層">${[1,2].map(n=>`<button type="button" data-floor="${n}">${n}F</button>`).join('')}</div>
      <div class="tc-switch" role="group" aria-label="顯示地圖圖層">${Object.entries(layers).map(([k,v])=>`<button type="button" data-layer-choice="${k}">${v}</button>`).join('')}</div>
     </div>
     <div class="tc-map-cue" id="tc-map-cue" role="status"></div>
     <div id="tc-map-picture" class="tc-map-picture"></div>
     <div class="tc-map-footer"><output id="tc-coord">移動游標或輕點地圖查看座標</output><span>東向右 · 南向下</span></div>
     <p id="tc-coverage" class="tc-coverage"></p>
     <ul class="tc-map-key" aria-label="地圖圖例">
      <li><i data-key="ground"></i>舊檔地形／物件</li><li><i data-key="walk"></i>候選可走</li><li><i data-key="blocked"></i>阻擋</li>
      <li><i data-key="portal"></i>樓內傳送</li><li><i data-key="window"></i>上樓時段符合</li><li><i data-key="boundary"></i>時段交界</li>
      <li><i data-key="closed"></i>時段不符</li>
      <li><i data-key="transfer"></i>傳送方向（非步行路線）</li><li><i data-key="flag"></i>有觸發紀錄</li>
     </ul>
    </div>
    <aside class="tc-inspector" aria-label="時段與傳送點資料">
     <div id="tc-coordinate-guide">
      <section id="tc-point-info" class="tc-point-info" aria-label="所選座標"></section>
      <div id="tc-picker"></div>
     </div>
     <section class="tc-entry" aria-label="地面入口">
      <div id="tc-entry"></div>
      <details class="tc-entrance-reference"><summary>查看全部入口時段</summary>
       <dl class="tc-entry-table">${windows.map(([k,a,b])=>`<div><dt><strong>${e(sites[k].name)}</strong> <span>${label(sites[k].xy)}</span></dt><dd>${windowLabel(a,b)}</dd></div>`).join('')}</dl>
       <p>交界時請核對入口是否出現。</p>
      </details>
     </section>
    </aside>
   </div>
  </section>
  <div class="tc-reference">
   <details class="tc-sources"><summary>備註：資料來源與版本差異</summary>
    <p>一樓 16 段、二樓 12 段，各自從天色泛白開始。綠框表示兩個圖示之間的上樓點，並非即時偵測。切換至「單一圖示」可查看交界及樓內傳送。攻略圖沒有精確鐘點，交界的切換瞬間未確認。</p>
    <p>入口、傳送座標與時段以四幅攻略圖為準；轉層順序及監獄規則依玩家補充。第一段虛線只連接攻略表中的起點和落點，不是步行路線。上樓表沒有落點座標，不畫跨層連線。</p>
    <p>樓層圖按 2019 年 Reader 舊檔重繪；高亮按舊底圖標示所在房區，不代表同房的落點與上樓點之間已核對可通行。空白不代表可以通行；其他觸發紀錄未確認去向。</p>
    <p><a href="LifeStorm2-時空城轉場查核.md" download>下載核對記錄</a></p>
    <details><summary>查看原方向圖與第一層等距底圖</summary>
     <p>方向圖與重建底圖不表示步行路線。</p>
     <div class="tc-archive"><a href="assets/timecastle/direction.gif" target="_blank" rel="noopener noreferrer"><img src="assets/timecastle/direction.gif" alt="原攻略的第一層方向圖" loading="lazy"></a>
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
 const pointStep=p=>p?.targets?1:p?.times?state.floor+1:0;
 const pointName=p=>p.targets?'第一段 · 樓內傳送':p.times?`第${state.floor===1?'二':'三'}段 · 上${floors[state.floor]}`:'觸發點';
 const timing=p=>p.times?roomTiming(p.times,state.time,period()):p.targets&&!state.interval&&!firstTarget(p.targets,state.time)?'unlisted':'';
 const timingLabel={within:'時段符合',boundary:'時段交界',closed:'時段不符',unlisted:'時段未列'};
 const selectedRoom=(p,land)=>land?roomAreas[state.floor].find(([, ,destination])=>destination&&key(destination)===key(land)):
  p?.times?roomAreas[state.floor].find(([gate])=>key(gate)===key(p.xy)):null;
 function timingTip(gate){
  const [a,b]=nextRoomWindow(gate.times,state.time);
  return `等到「${dial[a].label}」至「${dial[b].label}」的時段。`;
 }
 function renderClock(){
  const t=dial[state.time],span=period(),all=periods[state.floor];
  $('.tc-timebar').dataset.mode=span?'period':'sky';
  for(const b of root.querySelectorAll('[data-clock-mode]'))b.setAttribute('aria-pressed',String(b.dataset.clockMode===(span?'period':'sky')));
  $('#tc-period-title').textContent=span?`上${floors[state.floor]} · 第 ${all.indexOf(span)+1} / ${all.length} 段`:'單一圖示對照';
  $('#tc-period-help').textContent=span?'手動對照兩圖之間的天色，請避開交界。':'琥珀色虛線表示交界，未確認哪一邊生效。';
  $('.tc-main-dial').innerHTML=span?'':clock(t.id);
  $('#tc-sky-label').innerHTML=span?windowLabel(span.start,span.end):e(t.label);
 }
 function renderEntry(){
  const span=period();
  const current=windows.filter(([,a,b])=>span?
   (span.start!==b&&within(span.start,a,b))||(a!==span.end&&within(a,span.start,span.end)):within(state.time,a,b));
  // The scan uses a bright transitional sky at the snow/jungle boundary.
  if(state.time===14)current.push(windows[0]);
  const entryHtml=current.map(([k])=>`<li><strong>${e(sites[k].name)}</strong><span>${label(sites[k].xy)}</span></li>`).join('');
  const photos=current.map(([k])=>{
   const [x,y]=platePositions[k],name=e(sites[k].name);
   return `<figure><a class="tc-entry-shot" href="${entrancePlate}" target="_blank" rel="noopener noreferrer" style="--tc-shot-x:${-x/8.1}%;--tc-shot-y:${-y/10}%" aria-label="查看${name}的入口攻略原圖">
    <img src="${entrancePlate}" width="810" height="1000" loading="lazy" alt="${name}的時空城入口截圖"></a>
    <figcaption>${current.length>1?name+' · ':''}入口截圖</figcaption></figure>`;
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
   <g class="tc-room-focus" aria-hidden="true"></g>
   <path class="tc-map-grid" d="${lines}"/><g class="tc-map-axis" aria-hidden="true">${numbers}</g>
   <defs><marker id="tc-transfer-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="2.5" markerHeight="2.5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10Z"/></marker></defs>
   <g class="tc-transfer" aria-hidden="true"></g><g class="tc-markers">${markers}</g></svg>`;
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
  picker.innerHTML=group('樓內傳送表',list.filter(p=>p.targets))+group(`房間傳送表 · 上${floors[state.floor]}`,list.filter(p=>p.times))+group('其他觸發點',list.filter(p=>p.flag&&!p.targets&&!p.times));
 }
 function paintRoomHighlights(activeRoom){
  const focus=$('.tc-room-focus');
  if(!reconstruction?.[ids[state.floor]]){focus.innerHTML='';return;}
  const inset=.4;
  focus.innerHTML=roomAreas[state.floor].map(room=>{
   const [gate,[x,y,w,h]]=room,gateKey=key(gate);
   const status=timing(points.get(gateKey)),selected=room===activeRoom;
   if(status==='closed'&&!selected)return '';
   return `<rect data-room="${gateKey}" data-room-state="${status}" data-selected="${selected}"
    x="${x+inset}" y="${y+inset}" width="${w-inset*2}" height="${h-inset*2}" rx=".8"/>`;
  }).join('');
 }
 function showTransfer(start,land){
  const overlay=$('.tc-transfer');
  if(!land){overlay.innerHTML='';return;}
  const [x,y]=start.map(n=>n+.5),[a,b]=land.map(n=>n+.5);
  const d=Math.hypot(a-x,b-y),gap=2.2;
  const line=`M${x+(a-x)*gap/d} ${y+(b-y)*gap/d}L${a-(a-x)*gap/d} ${b-(b-y)*gap/d}`;
  overlay.innerHTML=`<path class="tc-transfer-outline" d="${line}"/><path class="tc-transfer-line" d="${line}" marker-end="url(#tc-transfer-arrow)"/>
   <circle class="tc-transfer-end" cx="${a}" cy="${b}" r="1.7"/><circle class="tc-transfer-dot" cx="${a}" cy="${b}" r=".55"/>`;
 }
 function paintCue(p,land,status,gate){
  const cue=$('#tc-map-cue'),stage=pointStep(p);
  const gates=[...points.values()].filter(pin=>pin.times);
  const b=gates.filter(pin=>timing(pin)==='boundary').length;
  const lit=gates.find(pin=>timing(pin)==='within');
  const match=lit?`上${floors[state.floor]}：${label(lit.xy)}`:
   `上${floors[state.floor]}：${b?`${b} 間房在時段交界`:'此時段沒有符合的房間'}`;
  cue.dataset.state=status||(lit?'within':b?'boundary':'');
  const gateStatus=gate?timing(gate):'';
  cue.innerHTML=land?`<strong>${label(p.xy)} ${icon('arrow')} ${label(land)}</strong><span>${gate?
   `同房上樓點：${label(gate.xy)} · ${timingLabel[gateStatus]}`:'虛線是傳送方向。'}</span>`:
   status==='closed'?`<strong>所選點時段不符，會傳到監獄</strong><span>${match}。${timingTip(p)}</span>`:
   status==='boundary'?`<strong>符合圖示起訖，先核對遊戲畫面</strong><span>${match}。</span>`:
   status==='within'?`<strong>${label(p.xy)} · 符合上${floors[state.floor]}時段</strong><span>攻略圖未列出該樓層的落點座標。</span>`:
   status==='unlisted'?'<strong>第一段未列此時段</strong><span>先核對遊戲時鐘；時間不符會傳到監獄。</span>':
   `<strong>${match}</strong><span>${state.interval?'綠框是這段的上樓房間。用箭頭查看相鄰時段。':state.floor===1?
    (firstTarget(first[0][1],state.time)?'點方形標記，查看第一段傳送落點。':'第一段傳送表未列此時段，先不要進入。'):
    '點圓形標記，核對上三樓的時段。'}</span>`;
  for(const [i,step] of [...root.querySelectorAll('.tc-steps li')].entries()){
   step.dataset.active=String(stage?stage===i+1:state.floor===1?i<2:i===2);
  }
 }
 function roomTimes(gate,fromLanding){
  const status=timing(gate),level=floors[state.floor];
  return `<div class="tc-point-fact tc-room-times">
   ${fromLanding?`<strong>落點房間的上樓點</strong>
    <button type="button" class="tc-room-jump" data-room-gate="${key(gate.xy)}" aria-label="查看同房上樓點，${label(gate.xy)}">${label(gate.xy)} ${icon('arrow')}</button>`:`<strong>上${level}的正確時段</strong>`}
   <p class="tc-time-status" data-state="${status}">${status==='closed'?'時段不符，使用這個點會傳到監獄。':status==='boundary'?'所選圖案在時段交界；實際切換點未確認。':`時段符合，這個點通往${level}。`}</p>
   <ul class="tc-window-list">${gate.times.map(([a,b])=>`<li data-active="${state.interval?state.time===a:within(state.time,a,b)}"><button type="button" data-room-time="${a}" data-time-gate="${key(gate.xy)}" aria-label="預覽房間時段：${e(dial[a].label)}至${e(dial[b].label)}">${windowLabel(a,b)}</button></li>`).join('')}</ul>
   <small>${fromLanding?'點選圖示可預覽；同房步行路線未核對。':`點選圖示可預覽；圖表未列出${level}的落點座標。`}</small>
  </div>`;
 }
 function paintPoint(){
  const p=state.selected&&points.get(key(state.selected));
  const land=p?.targets&&!state.interval?firstTarget(p.targets,state.time):null,status=p?timing(p):'';
  const room=selectedRoom(p,land),gate=room?points.get(key(room[0])):null;
  showTransfer(p?.xy,land);
  paintRoomHighlights(room);
  paintCue(p,land,status,gate);
  for(const el of root.querySelectorAll('[data-point]')){
   el.setAttribute('aria-pressed',String(Boolean(p&&el.dataset.point===key(p.xy))));
   const pin=points.get(el.dataset.point),windowState=timing(pin);
   el.dataset.window=windowState;
   el.setAttribute('aria-label',`${pointName(pin)}，${label(pin.xy)}${windowState?'，'+timingLabel[windowState]:''}`);
   if(el.classList.contains('tc-marker')){
    el.querySelector('title').textContent=`${pointName(pin)} · ${label(pin.xy)}${windowState?' · '+timingLabel[windowState]:''}${pin.flag?' · 有觸發紀錄':''}`;
   }else{
    el.innerHTML=`${label(pin.xy)}${windowState?`<small>${timingLabel[windowState]}</small>`:''}`;
   }
  }
  if(!p){
   summary.innerHTML='<h2>查看傳送點</h2><p>點圓形標記查看上樓時段。'+(state.floor===1?'點方形標記切換至單一圖示，查樓內傳送落點。':'')+'時段不符會傳到監獄。</p>';
   return;
  }
  summary.innerHTML=`<h2 tabindex="-1">${pointName(p)}</h2><p class="tc-selected-xy">${label(p.xy)}</p>
   ${p.targets?`<div class="tc-point-fact">${land?`<p>攻略表落點：<b>${label(land)}</b></p>`:
    '<p class="tc-time-status" data-state="unlisted">所選時段未列在第一層傳送表中。</p><small>不套用相鄰欄；時間不符會傳到監獄。</small>'}
    <details class="tc-destinations"><summary>查看八個時段及落點</summary><ul>${columns.map((t,i)=>`<li><button type="button" data-clock="${t}" aria-current="${state.time===t}">${clock(t)} ${e(dial[t].label)}</button><span>${label(p.targets[i])}</span></li>`).join('')}</ul></details></div>`:''}
   ${gate?roomTimes(gate,Boolean(land)):''}
   ${p.flag?`<p class="tc-verification">${pointStep(p)?'此處有觸發紀錄。':'此處有觸發紀錄，去向未確認。'}</p>`:''}`;
 }
 function renderLayer(){
  region.dataset.layer=state.layer;
  for(const b of root.querySelectorAll('[data-layer-choice]'))b.setAttribute('aria-pressed',String(state.layer===b.dataset.layerChoice));
  for(const b of root.querySelectorAll('[data-floor]'))b.setAttribute('aria-pressed',String(state.floor===Number(b.dataset.floor)));
 }
 function sync(){
  const query=new URLSearchParams({floor:state.floor,layer:state.layer});
  if(state.interval)query.set('period',periodAt(state.floor,state.time)+1);
  else query.set('time',state.time);
  if(state.selected)query.set('point',key(state.selected));
  updateURL(query);
 }
 function setTime(n){state.time=n;renderClock();renderEntry();paintPoint();sync();}
 function stepTime(delta){
  const order=state.interval?periods[state.floor].map(slot=>slot.start):skyOrder;
  setTime(order[(order.indexOf(state.time)+delta+order.length)%order.length]);
 }
 function refresh(){drawMap();paintPicker();renderLayer();paintPoint();}
 function select(k,time){
  const p=points.get(k);if(!p)return;
  state.selected=p.xy;
  coord.textContent=label(p.xy);
  if(p.targets&&state.interval){state.interval=false;setTime(state.time);}
  else if(time===undefined){paintPoint();sync();}
  else{state.interval=true;setTime(time);}
 }
 root.addEventListener('click',event=>{
  const button=event.target.closest('[data-floor],[data-clock-mode],[data-layer-choice],[data-time-step],[data-point],[data-clock],[data-room-gate],[data-room-time]');
  if(!button)return;
  if(button.hasAttribute('data-floor')){
   const n=Number(button.dataset.floor);
   if(n!==state.floor){
    state.floor=n;state.selected=null;
    if(state.interval)state.time=period().start;
    refresh();renderClock();renderEntry();sync();
   }
  }else if(button.hasAttribute('data-clock-mode')){
   state.interval=button.dataset.clockMode==='period';
   if(state.interval){
    if(state.selected&&points.get(key(state.selected))?.targets){state.selected=null;coord.textContent='移動游標或輕點地圖查看座標';}
    state.time=period().start;
   }
   setTime(state.time);
  }else if(button.hasAttribute('data-layer-choice')){state.layer=button.dataset.layerChoice;renderLayer();sync();}
  else if(button.hasAttribute('data-time-step'))stepTime(Number(button.dataset.timeStep));
  else if(button.hasAttribute('data-clock')){
   const n=Number(button.dataset.clock);setTime(n);
   $('.tc-destinations').open=true;
   root.querySelector(`[data-clock="${n}"]`)?.focus({preventScroll:true});
  }else if(button.hasAttribute('data-room-gate')){
   select(button.dataset.roomGate);
   summary.querySelector('h2')?.focus({preventScroll:true});
  }else if(button.hasAttribute('data-room-time')){
   const gate=points.get(button.dataset.timeGate);
   if(!gate?.times)return;
   const n=Number(button.dataset.roomTime);
   select(key(gate.xy),n);
   summary.querySelector(`[data-room-time="${n}"]`)?.focus({preventScroll:true});
  }else select(button.dataset.point);
 });
 $('.tc-clock-stepper').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  stepTime(event.key==='ArrowLeft'?-1:1);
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
 function readCoord(event){
  const svg=region.querySelector('svg'),matrix=svg?.getScreenCTM();
  if(!matrix)return;
  const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;
  const q=p.matrixTransform(matrix.inverse()),x=Math.floor(q.x),y=Math.floor(q.y),s=size[state.floor];
  if(x>=0&&x<s&&y>=0&&y<s)coord.textContent=label([x,y]);
 }
 region.addEventListener('pointermove',readCoord);
 region.addEventListener('pointerdown',readCoord);
 refresh();renderClock();renderEntry();
 fetch(new URL(dataURL,document.baseURI)).then(response=>{if(!response.ok)throw Error('Map asset unavailable');return response.json();}).then(m=>{
  if(!root.isConnected)return;
  reconstruction=m;mapStatus='ready';refresh();
 }).catch(()=>{if(root.isConnected){mapStatus='error';refresh();}});
};
