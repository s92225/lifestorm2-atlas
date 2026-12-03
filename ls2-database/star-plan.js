'use strict';
// Scenario estimates, not a server progression formula. Each candidate is a complete set of promotions.
(() => {
 const names=['一轉','二轉','三轉'];
 function plan({stage,level,missing,late,reset,mode,highest,min,cap,post=false,lockFirst=false}, limits){
  let best=null;
  function finishWarrior(lv,peakEver,gained,lateGained,cost,peak,rows){
   if(lv>cap)return;
   const base=mode==='once'?Math.max(lv,peakEver):lv;
   const want=Math.max(0,missing-gained,late-lateGained);
   const available=mode==='ten'?Math.floor((cap-lv)/10):Math.max(0,Math.floor(cap/10)-Math.floor(base/10));
   if(limits){limits.late=Math.max(limits.late,lateGained+available);if(lateGained+available>=late)limits.total=Math.max(limits.total,gained+available);}
   if(want>available)return;
   const exit=!want?lv:mode==='ten'?lv+want*10:(Math.floor(base/10)+want)*10;
   const top=Math.max(peak,exit),spent=cost+exit-lv;
   if(!best||top<best.peak||(top===best.peak&&spent<best.cost))best={peak:top,cost:spent,total:gained+want,rows:[...rows,{i:3,lv,exit,gain:want}]};
  }
  function visit(i,lv,peakEver,gained,cost,peak,rows){
   for(let exit=Math.max(lv,min[i]);exit<=(lockFirst&&i===0?Math.min(cap,min[0]):cap);exit++){
    if(i>0&&exit%2)continue; // only even departures: no assertion about half-level rounding
    const top=Math.max(peak,exit);if(best&&top>best.peak)break;
    const gain=mode==='ten'&&i>0?Math.floor((exit-lv)/10):Math.max(0,Math.floor(exit/10)-Math.floor((mode==='once'?Math.max(lv,peakEver):lv)/10));
    const after=i===0?reset:exit/2, total=gained+gain, spent=cost+exit-lv;
    if(i===2&&!post){
     if(limits){limits.late=Math.max(limits.late,gain);if(gain>=late)limits.total=Math.max(limits.total,total);}
     if(total<missing||gain<late)continue;
    }
    const path=[...rows,{i,lv,exit,after,gain}];
    if(i<2)visit(i+1,after,Math.max(peakEver,exit,after),total,spent,top,path);
    else if(post)finishWarrior(after,Math.max(peakEver,exit),total,gain,spent,top,path);
    else if(!best||top<best.peak||(top===best.peak&&spent<best.cost))best={rows:path,peak:top,cost:spent,total};
   }
  }
  if(stage===3)finishWarrior(level,highest,0,0,0,0,[]);else visit(stage,level,highest,0,0,0,[]);return best;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports=plan;return;}
 const input=(key,label,value,max,min=0)=>`<label>${label}<input required type="number" name="${key}" value="${value}" min="${min}" max="${max}" step="1"></label>`;
 const quests=['quest-adventurer','quest-explorer','quest-hero'];
 function feature(id){
  const stage=quests.indexOf(id);if(stage<0)return '';
  return `<a class="star-feature" href="#/tools/star-planner?stage=${stage}">
   <span class="star-feature-copy"><small>角色規劃工具</small><strong>轉職等級計算機</strong><span>選擇技能星數，查看每一轉要練到幾級。</span></span>
   <svg class="feature-chart" viewBox="0 0 110 55" aria-hidden="true"><path d="m4 44 28-20 23 10 32-24 18 4" fill="none" stroke="currentColor" stroke-dasharray="3 3"/><g fill="currentColor"><circle cx="4" cy="44" r="3"/><circle cx="32" cy="24" r="3"/><circle cx="55" cy="34" r="3"/><path d="m87 1 2.5 6 6.5 3-6.5 2.5L87 19l-2.5-6.5L78 10l6.5-3z"/></g></svg>
   <span class="feature-arrow" aria-hidden="true">→</span></a>`;
 }
 function panel(stage){
  return `<section class="star-plan star-workspace" aria-labelledby="star-tool-title"><header class="planner-banner"><div><h1 tabindex="-1" id="star-tool-title">轉職等級計算機</h1><p>選擇技能星數，查看每一轉的建議等級。</p></div></header>
  <p class="star-version-note"><strong>試算規則：</strong>二、三轉按等級減半計算。三轉減半已確認；奇數等級的取整方式尚未確認。<a href="#/entry/quest-hero">查看三轉規則</a></p><form>
  <div class="star-fields"><label>技能達標時間<select name="deadline"><option value="post">可在三轉後補齊</option><option value="pre">必須在三轉前達標</option></select></label><label>目前階級<select name="stage">${['見習生（一轉前）','冒險者（二轉前）','探險家（三轉前）','勇者（三轉後）'].map((s,i)=>`<option value="${i}" ${i===stage?'selected':''}>${s}</option>`).join('')}</select></label>
  ${input('level','目前等級',stage===0?1:30,100,1)}</div><p data-start-note></p>${window.LS2SkillBuild.fields()}<div data-manual><div class="star-fields">${input('missing','距離目標尚欠星數',6,32)}
  ${input('late','其中須在二轉後取得',0,32)}</div>
  <p><small>請先扣除未分配星數。</small></p></div>
  <details class="star-advanced"><summary>調整轉職等級與規則 <small data-rule-summary></small></summary><div class="star-fields"><label>第四項技能可否預留星數？<select name="reserve"><option value="no">不預留（保守估算）</option><option value="yes">假設可以預留</option></select></label><label>一轉後起始等級<select name="reset"><option value="30">30 級（玩家版本）</option><option value="15">15 級（舊攻略版本）</option></select></label>
  <label>得星規則<select name="mode"><option value="repeat">重練整十級也得星（玩家實測）</option><option value="ten">轉職後每練滿十級得星（比較用）</option><option value="once">只計首次達到的整十級</option></select></label>
  <label data-high hidden>角色歷來最高等級<input name="highest" type="number" value="${stage===0?1:30}" min="1" max="100" step="1" disabled required></label></div>
  <fieldset><legend>轉職等級</legend><p><small>自訂練級範圍，非任務門檻。</small></p><div class="star-fields">
  ${names.map((n,i)=>input('min'+i,n+'前最低',30,100,1)).join('')}${input('cap','願意練到的最高等級',80,100,1)}</div><label data-lock-first style="display:flex;align-items:center"><input style="width:auto;min-height:auto" type="checkbox" name="lockFirst">固定在「一轉前最低」所填的等級一轉</label></fieldset></details>
  <button class="primary" type="submit">計算各轉等級</button><section class="star-answer" tabindex="-1" aria-label="試算結果" hidden></section>
  <details><summary>計算方式與舊版資料</summary><p>優先降低整段行程的最高等級；若有多個方案，選擇合計升級次數較少者。這不是練功時間或通關戰力預測。假設已獲星數保留，創角時三項原有技能各有 1 星；二轉才習得的第四項技能另計，不預算附送星數。二、三轉採用玩家提供的等級減半規則，只比較偶數轉職，以免猜測進位方式。15 級選項只更改一轉，並非已驗證的整套舊版規則。</p>
  <p>舊資料記錄每十級可得一星。玩家已確認一轉回到 30 級，再升至曾到過的 40 級，可再獲一顆可分配星。玩家亦已確認二、三轉後重練仍可取得技能星。此為玩家所用版本的實測，不代表所有舊版本；三轉後仍能得星，可選擇在三轉前或三轉後達標。第一次升階最低等級亦有 20 級及 30 級兩種記錄。請以角色所屬版本為準：<a href="https://omega.idv.tw/gif/LIFESTORM2/ls2-newtokyo/007.html">樂園問答</a> · <a href="https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/lsturning1.html">羽化轉職</a> · <a href="https://omega.idv.tw/gif/LIFESTORM2/ls2hk/control/control.html">角色操作說明</a>。</p></details></form></section>`;
 }
 window.LS2StarPlan={panel,feature,sync};
 function sync(f){
  const e=f.elements,stage=+e.stage.value;
  // Update the suggested starting level on a stage change, not while editing an existing level.
  if(f.dataset.stage!==undefined&&+f.dataset.stage!==stage){
   const previousDefault=+f.dataset.stage===0?1:30;
   if(+e.level.value===previousDefault)e.level.value=stage===0?'1':'30';
   if(+e.highest.value===previousDefault)e.highest.value=e.level.value;
  }
  f.dataset.stage=stage;
  for(let i=0;i<3;i++)e['min'+i].disabled=i<stage;
  e.lockFirst.disabled=stage!==0;e.lockFirst.closest('label').hidden=stage!==0;
  if(stage===3)e.deadline.value='post';e.deadline.disabled=stage===3;
  const fresh=stage===0&&+e.level.value===1;
  f.querySelector('[data-start-note]').textContent=fresh?'創角：3 項技能各 1 ★　·　每升至整十級 ＋1 ★':'';
  f.querySelector('[data-rule-summary]').textContent=(stage===0&&e.lockFirst.checked?'一轉 '+e.min0.value+' 級 · ':'')+'上限 '+e.cap.value+' 級';
  window.LS2SkillBuild.sync(f);e.reset.disabled=stage>0;
  e.highest.disabled=fresh||e.mode.value!=='once';e.highest.closest('label').hidden=e.highest.disabled;
 }
 document.addEventListener('input',ev=>{const f=ev.target.closest('.star-plan form');if(f){sync(f);const out=f.querySelector('.star-answer');out.hidden=true;out.replaceChildren();}});
 document.addEventListener('submit',ev=>{
  const f=ev.target;if(!f.matches('.star-plan form'))return;ev.preventDefault();const e=f.elements,n=k=>+e[k].value;
  const out=f.querySelector('.star-answer');
  function show(kind,title,body){
   out.dataset.state=kind;
   out.innerHTML=`<header><span>試算結果</span><h3>${title}</h3></header>${body}`;
   out.hidden=false;out.focus({preventScroll:true});out.scrollIntoView({block:'center',behavior:'instant'});
  }
  const budget=window.LS2SkillBuild.sync(f);
  if(budget.late>budget.missing){show('notice','請檢查星數','<p>二轉後所需星數不能多於三轉前尚欠的總星數。</p>');return;}
  if(!e.highest.disabled&&n('highest')<n('level')){show('notice','請檢查最高等級','<p>歷來最高等級不能低於目前等級。</p>');return;}
  if(n('stage')===0&&e.lockFirst.checked&&n('min0')<n('level')){show('notice','固定的一轉等級低於目前等級','<p>請提高一轉等級，或取消固定。</p>');return;}
  const settings={post:e.deadline.value==='post',lockFirst:n('stage')===0&&e.lockFirst.checked,stage:n('stage'),level:n('level'),...budget,reset:n('reset'),mode:e.mode.value,highest:e.highest.disabled?n('level'):n('highest'),min:[0,1,2].map(i=>n('min'+i)),cap:n('cap')};
  const limits={total:-1,late:-1}, r=plan(settings,limits);
  function milestones(result){
   let earned=0,lateEarned=0;
   return `<ol class="star-stages">${result.rows.map(t=>{
    earned+=t.gain;if(t.i>=2)lateEarned+=t.gain;
    const remaining=Math.max(0,budget.missing-earned,budget.late-lateEarned);
    return `<li><div class="star-step"><b>${t.i===3?"三轉後":names[t.i]+"前"}</b><span>${t.lv===t.exit?'目前等級已足夠':`由 ${t.lv} 級起練`}</span></div>
     <div class="star-level"><strong>${t.exit} 級</strong><span>${t.i===3?'完成星數目標':'在此等級'+names[t.i]}</span></div>
     <div class="star-progress"><b>本段 ＋${t.gain} 星</b><span>累計新增 ${earned} 星 · ${remaining?'尚欠 '+remaining+' 星':'星數達標'}</span></div></li>`;
   }).join('')}</ol>`;
  }
  const birth=settings.stage===0&&settings.level===1;
  const startingNote=birth?'<p>起點：三項初始技能各 1 星（共 3 星，已分配）。以下只列升級新獲得的星數。</p>':'';
  if(r){
   show('success','建議練級路線',`${milestones(r)}
    <p>達標時共新增 <b>${r.total} 星</b>（目標 ${budget.missing} 星）。${budget.late?`其中二轉後新增 ${r.rows.filter(t=>t.i>=2).reduce((sum,t)=>sum+t.gain,0)} 星，符合至少 ${budget.late} 星的要求。`:''}</p>`);return;
  }
  const reason=limits.late<0?'目前等級或各轉最低等級，與所設的上限不相容。':limits.late<budget.late
   ?`二轉後需要 ${budget.late} 星，按現有設定最多可得 ${limits.late} 星，尚差 ${budget.late-limits.late} 星。`
   :`目標為 ${budget.missing} 星，上限內最多可得 ${limits.total} 星，尚差 ${budget.missing-limits.total} 星。${budget.late?'此上限已計入二轉後至少取得 '+budget.late+' 星的要求。':''}`;
  const next=settings.cap<100&&plan({...settings,cap:100});
  show('notice',`${settings.cap} 級上限內沒有符合條件的方案`,`<p>${reason}</p>${next?`<h4>若接受上限 ${next.peak} 級，可採用以下轉職路線</h4>${startingNote}${milestones(next)}<button type="button" data-next-cap="${next.peak}">採用 ${next.peak} 級上限重新計算 →</button>`:'<p>即使把上限設為 100 級也無法達成；請檢查最低等級或調低目標星數。</p>'}`);
 });
 document.addEventListener('click',ev=>{const b=ev.target.closest('.star-answer [data-next-cap]');if(b){const f=b.closest('form');f.elements.cap.value=b.dataset.nextCap;sync(f);f.requestSubmit();}});
})();
