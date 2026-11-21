'use strict';
window.mountLS2TimeCastle=function(root, params, updateURL){
 const {phases,entrances,source,directions,clockNotes}=window.LS2TimeCastle;
 const indoor=window.LS2TimeCastleIndoor?.first;
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
 const lamps={blue:'藍燈',red:'紅燈'},dirs={E:'東',W:'西',N:'北',S:'南'},chambers={horn:'角',blade:'刃'};
 const img=(name,cls)=>`<img class="${cls}" src="assets/timecastle/${name}.gif" alt="" width="76" height="45" draggable="false">`;
 const read=p=>{
  const phase=phases.find(r=>r.id===p.get('phase'))??phases[0];
  return {phase,lamp:Object.hasOwn(lamps,p.get('lamp'))?p.get('lamp'):phase.ghost[1],view:indoor&&p.get('view')==='indoor'?'indoor':'transfer'};
 };
 root.innerHTML=`
  <div class="tc-layout">
   <div class="tc-switches">
    <fieldset><legend>選擇遊戲時段</legend>
     <p id="tc-phase-help">請按遊戲中的天空選擇時段；各時段的確切鐘點尚未確認。</p>
     <div class="tc-phases" aria-describedby="tc-phase-help">${phases.map((p,i)=>`<label>
      <input type="radio" name="tc-phase" value="${p.id}"><span>${img(p.id,'tc-sky')}<span class="tc-phase-label"><small>${String(i+1).padStart(2,'0')}</small>${e(p.label)}</span></span></label>`).join('')}</div>
    </fieldset>
    <fieldset><legend>選擇魔法陣燈色</legend><div class="tc-lamps">${Object.entries(lamps).reverse().map(([k,label])=>`<label>
     <input type="radio" name="tc-lamp" value="${k}"><span>${img(k,'tc-lamp')} ${e(label)}</span></label>`).join('')}</div></fieldset>
    <p class="tc-hint">切換時段會保留所選燈色。未確認的組合不會顯示目的地。</p>
   </div>
   <section class="tc-transfer" aria-label="時空城地圖">
    ${indoor?`<div class="tc-view-switch" role="group" aria-label="地圖視圖">
     <button type="button" data-tc-view="transfer" aria-controls="tc-result">轉場圖</button>
     <button type="button" data-tc-view="indoor" aria-controls="tc-indoor">第一層底圖</button>
    </div>`:''}
    <div class="tc-result" id="tc-result"></div>
    ${indoor?`<div class="tc-result tc-indoor" id="tc-indoor" hidden>
     <header><div><h2>時空城第一層</h2><p>Reader 重建底圖 · ${indoor.id}.dat</p></div></header>
     <figure><img src="${e(indoor.src)}" width="${indoor.width}" height="${indoor.height}" alt="時空城第一層等距室內底圖：中央方形房間及四周房間" loading="lazy">
     <p class="tc-indoor-error" hidden>底圖未能載入，請切換至「轉場圖」。</p></figure>
     <footer>底圖有缺格，未能確認步行路線或室內傳送點。「鬼與魔之間」暫無底圖，請以轉場圖查閱目的地。</footer>
    </div>`:''}
   </section>
  </div>
  <section class="map-context tc-sources" aria-labelledby="tc-sources-title">
    <h2 id="tc-sources-title">原圖與核對記錄</h2>
    <details><summary>查看原攻略方向圖</summary>
      <p>此圖只表示方向。第一層的實際地形請另見 Reader 底圖。</p>
      <img src="assets/timecastle/direction.gif" alt="舊攻略方向圖：北上、東右、南下、西左" loading="lazy">
      <p><a href="${e(directions)}" target="_blank" rel="noopener noreferrer">開啟原圖 ${icon('external')}</a></p>
    </details>
    <details><summary>備註：時段與傳送資料來源</summary><p><a href="${e(source)}" target="_blank" rel="noopener noreferrer">精靈聯盟時空城攻略 ${icon('external')}</a> ·
    <a href="${e(clockNotes)}" target="_blank" rel="noopener noreferrer">遊戲時鐘記錄 ${icon('external')}</a> ·
    <a href="LifeStorm2-時空城轉場查核.md" download>九個時段的核對記錄</a></p></details>
  </section>
  <p class="sr" role="status" id="tc-live"></p>`;
 for(const picture of root.querySelectorAll('img'))picture.addEventListener('error',()=>{
  picture.hidden=true;
  const msg=picture.nextElementSibling;
  if(msg?.matches('.tc-indoor-error'))msg.hidden=false;
 },{once:true});
 const result=root.querySelector('#tc-result'),live=root.querySelector('#tc-live');
 const terrain=root.querySelector('#tc-indoor'),viewButtons=[...root.querySelectorAll('[data-tc-view]')];
 const unrecorded='<span class="tc-unrecorded">去向未確認</span>';
 const notMatched='<span class="tc-unrecorded">此燈色的去向未確認</span>';
 function route(p){return p?`打破${dirs[p[0]]}方狂氣之壁 → ${dirs[p[1]]}方魔法陣`:unrecorded;}
 function render(p){
  const {phase,lamp,view}=read(p),entry=entrances[phase.entrance],matches=phase.ghost[1]===lamp;
  for(const button of viewButtons)button.setAttribute('aria-pressed',String(button.dataset.tcView===view));
  result.hidden=view==='indoor';
  if(terrain)terrain.hidden=view!=='indoor';
  root.querySelector('.tc-hint').textContent=view==='indoor'
   ?'底圖不隨時段或燈色改變。選定後，請切換至「轉場圖」查看目的地。'
   :'切換時段會保留所選燈色。未確認的組合不會顯示目的地。';
  for(const input of root.querySelectorAll('input[name=tc-phase]'))input.checked=input.value===phase.id;
  for(const input of root.querySelectorAll('input[name=tc-lamp]'))input.checked=input.value===lamp;
  result.innerHTML=`
   <header><div><h2 id="tc-result-title">轉場圖</h2><p>${e(phase.label)} · ${lamps[lamp]}</p></div><span class="tc-mode">只顯示轉場</span></header>
   <ol class="tc-stages">
    <li><span class="tc-icon">${icon('pin')}</span><div><h3>大地圖入口</h3><strong>${e(entry.name)}</strong><small>東 ${entry.xy[0]} · 南 ${entry.xy[1]}</small></div></li>
    <li><span class="tc-icon">${icon('map')}</span><div><h3>第一層魔法陣</h3><dl>
       <div><dt>角</dt><dd>${phase.horn?dirs[phase.horn]+'方魔法陣':unrecorded}</dd></div>
       <div><dt>刃</dt><dd>${phase.blade?dirs[phase.blade]+'方魔法陣':unrecorded}</dd></div></dl></div></li>
    <li data-gate-state="${matches?'matched':'unknown'}"><span class="tc-icon">${icon('cave')}</span><div><h3>第二層 · 鬼與魔之間</h3>
       ${matches?`從「${chambers[phase.ghost[0]]}」進入${lamps[lamp]}魔法陣`:`<p class="tc-unrecorded">${lamps[lamp]}的去向未確認。此時段可確認的組合是${lamps[phase.ghost[1]]}。</p>`}</div></li>
    <li><span class="tc-icon">${icon('flag')}</span><div><h3>第二層出發</h3><dl>
       <div><dt>夢幻之間 · 第三層</dt><dd>${matches?route(phase.dream):notMatched}</dd></div>
       <div><dt>命珠之間</dt><dd>${matches?route(phase.pearl):notMatched}</dd></div></dl></div></li>
   </ol>
   <footer>${indoor?'第一層已有底圖；「鬼與魔之間」的底圖尚未確認。':'尚未確認室內底圖。'}箭頭只表示傳送方向，不代表步行路線或即時狀態。</footer>`;
  live.textContent=view==='indoor'?'正在顯示時空城第一層底圖，步行路線尚未確認。':phase.label+'，'+lamps[lamp]+'，入口 '+entry.name+'。'+(matches?'已顯示傳送方向。':'所選燈色未有傳送記錄。');
 }
 let state=params;
 root.addEventListener('change',event=>{
  if(!event.target.matches('input[name=tc-phase],input[name=tc-lamp]'))return;
  const phase=root.querySelector('input[name=tc-phase]:checked').value;
  const lamp=root.querySelector('input[name=tc-lamp]:checked').value;
  state=new URLSearchParams({phase,lamp,...(read(state).view==='indoor'?{view:'indoor'}:{})});
  render(state);updateURL(state);
 });
 for(const button of viewButtons)button.addEventListener('click',()=>{
  const {phase,lamp,view}=read(state);
  if(button.dataset.tcView===view)return;
  state=new URLSearchParams({phase:phase.id,lamp,...(button.dataset.tcView==='indoor'?{view:'indoor'}:{})});
  render(state);updateURL(state);
 });
 render(state);
 return {render};
};
