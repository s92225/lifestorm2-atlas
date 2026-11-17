'use strict';
window.mountLS2TimeCastle=function(root, params, updateURL){
 const {phases,entrances,source,directions,clockNotes}=window.LS2TimeCastle;
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
 const lamps={blue:'藍燈',red:'紅燈'},dirs={E:'東',W:'西',N:'北',S:'南'},chambers={horn:'角',blade:'刃'};
 const img=(name,cls)=>`<img class="${cls}" src="assets/timecastle/${name}.gif" alt="" width="76" height="45" draggable="false">`;
 const read=p=>{
  const phase=phases.find(r=>r.id===p.get('phase'))??phases[0];
  return {phase,lamp:Object.hasOwn(lamps,p.get('lamp'))?p.get('lamp'):phase.ghost[1]};
 };
 root.innerHTML=`
  <div class="tc-layout">
   <div class="tc-switches">
    <fieldset><legend>揀遊戲時段</legend>
     <p id="tc-phase-help">認遊戲內天空圖；舊攻略冇寫實際鐘點。</p>
     <div class="tc-phases" aria-describedby="tc-phase-help">${phases.map((p,i)=>`<label>
      <input type="radio" name="tc-phase" value="${p.id}"><span>${img(p.id,'tc-sky')}<span class="tc-phase-label"><small>${String(i+1).padStart(2,'0')}</small>${e(p.label)}</span></span></label>`).join('')}</div>
    </fieldset>
    <fieldset><legend>揀魔法陣燈色</legend><div class="tc-lamps">${Object.entries(lamps).reverse().map(([k,label])=>`<label>
     <input type="radio" name="tc-lamp" value="${k}"><span>${img(k,'tc-lamp')} ${e(label)}</span></label>`).join('')}</div></fieldset>
    <p class="tc-hint">換時段時保留你揀嘅燈色；唔符合攻略嘅組合唔會顯示傳送去向。</p>
   </div>
   <section class="tc-transfer" aria-labelledby="tc-result-title"><div class="tc-result" id="tc-result"></div></section>
  </div>
  <section class="map-context tc-sources" aria-labelledby="tc-sources-title">
    <h2 id="tc-sources-title">原圖同查核記錄</h2>
    <details><summary>睇原攻略方向示意圖</summary>
      <p>呢張係舊攻略嘅方向圖，唔係已配對 Reader 底圖。</p>
      <img src="assets/timecastle/direction.gif" alt="舊攻略方向圖：北上、東右、南下、西左" loading="lazy">
      <p><a href="${e(directions)}" target="_blank" rel="noopener noreferrer">開啟原圖 ${icon('external')}</a></p>
    </details>
    <p><a href="${e(source)}" target="_blank" rel="noopener noreferrer">精靈聯盟時空城攻略 ${icon('external')}</a> ·
    <a href="${e(clockNotes)}" target="_blank" rel="noopener noreferrer">玩家舊時鐘備註 ${icon('external')}</a> ·
    <a href="LifeStorm2-時空城轉場查核.md" download>九個時段同來源</a></p>
  </section>
  <p class="sr" role="status" id="tc-live"></p>`;
 for(const picture of root.querySelectorAll('img'))picture.addEventListener('error',()=>{picture.hidden=true;},{once:true});
 const result=root.querySelector('#tc-result'),live=root.querySelector('#tc-live');
 const unrecorded='<span class="tc-unrecorded">舊攻略未記錄</span>';
 const notMatched='<span class="tc-unrecorded">所選燈色未核對</span>';
 function route(p){return p?`打破${dirs[p[0]]}方狂氣之壁 → ${dirs[p[1]]}方魔法陣`:unrecorded;}
 function render(p){
  const {phase,lamp}=read(p),entry=entrances[phase.entrance],matches=phase.ghost[1]===lamp;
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
       ${matches?`由「${chambers[phase.ghost[0]]}」入${lamps[lamp]}魔法陣`:`<p class="tc-unrecorded">未有${lamps[lamp]}去向記錄。呢個時段攻略只記載${lamps[phase.ghost[1]]}。</p>`}</div></li>
    <li><span class="tc-icon">${icon('flag')}</span><div><h3>第二層出發</h3><dl>
       <div><dt>夢幻之間 · 第三層</dt><dd>${matches?route(phase.dream):notMatched}</dd></div>
       <div><dt>命珠之間</dt><dd>${matches?route(phase.pearl):notMatched}</dd></div></dl></div></li>
   </ol>
   <footer>未配到 Reader 室內底圖。箭嘴只講傳送去向，唔係步行線，亦唔係即時狀態。</footer>`;
  live.textContent=e(phase.label)+'，'+lamps[lamp]+'，入口 '+entry.name+'。'+(matches?'已顯示攻略記載。':'所選燈色未有傳送記錄。');
 }
 let state=params;
 root.addEventListener('change',event=>{
  if(!event.target.matches('input[name=tc-phase],input[name=tc-lamp]'))return;
  const phase=root.querySelector('input[name=tc-phase]:checked').value;
  const lamp=root.querySelector('input[name=tc-lamp]:checked').value;
  state=new URLSearchParams({phase,lamp});
  render(state);updateURL(state);
 });
 render(state);
 return {render};
};
