'use strict';
window.LS2SkillBuild=(()=>{
 const records=()=>LS2.records.filter(r=>r.skill);
 function fields(){
  const options=records().map(r=>`<option value="${r.skill.goal}">${r.title}</option>`).join('');
  const strip=(key,label)=>`<div class="rating-strip" data-strip="${key}"><span class="rating-key">${label}</span><div class="star-track" role="radiogroup"></div><span class="rating-value" aria-hidden="true"></span><input type="hidden" name="${key}"></div>`;
  const row=i=>`<div class="skill-line"><div class="skill-slot" aria-hidden="true"><span>${String(i+1).padStart(2,'0')}</span><img alt="" hidden></div><div class="skill-choice"><small>${i===3?'二轉技能':'初始技能 '+(i+1)}</small><select aria-label="${i===3?'二轉技能':'初始技能 '+(i+1)}" name="pick${i}" required><option value="">選擇技能</option>${options}</select></div><div class="rating-pair" hidden>${strip('now'+i,'目前')}${strip('goal'+i,'目標')}</div></div>`;
  return `<div class="build-heading"><b>技能配置</b><select name="buildMode" aria-label="規劃方式"><option value="skills">按技能</option><option value="manual">按總星數</option></select></div><div data-skillbuild><div class="rating-guide"><span>選擇技能，再點星星。</span><button type="button" data-build-example>試用 54 級範例 ↗</button></div><div class="skill-roster">${[0,1,2,3].map(row).join('')}</div><p data-teacher></p><div class="star-balance"><label class="free-stars">未分配星數<input type="number" min="0" max="32" step="1" value="0" name="free" required></label><p data-budget aria-live="polite"></p></div></div>`;

 }
 function sync(f){
  const e=f.elements,active=e.buildMode.value==='skills',after=+e.stage.value>=2,box=f.querySelector('[data-skillbuild]');
  const fresh=+e.stage.value===0&&+e.level.value===1;
  function birthValue(field,value){
   if(fresh){
    if(field.dataset.beforeBirth===undefined)field.dataset.beforeBirth=field.value;
    field.value=value;
   }else if(field.dataset.beforeBirth!==undefined){
    field.value=field.dataset.beforeBirth;delete field.dataset.beforeBirth;
   }
  }
  birthValue(e.free,'0');
  e.free.readOnly=fresh;
  box.hidden=!active;f.querySelector('[data-manual]').hidden=active;e.missing.disabled=e.late.disabled=active;
  e.free.disabled=!active;e.reserve.disabled=!active||after;e.reserve.parentElement.hidden=after||!active;

  const ids=[0,1,2,3].map(i=>e['pick'+i].value),needs=[];
  for(const [i,id] of ids.entries()){
    const sel=e['pick'+i],n=e['now'+i],g=e['goal'+i],r=records().find(r=>r.skill.goal===id);sel.disabled=!active;
    for(const o of sel.options)o.disabled=!!o.value&&ids.some((x,j)=>j!==i&&x===o.value);
    if(sel.dataset.last!==id){sel.dataset.last=id;delete n.dataset.beforeBirth;n.value=i<3&&r?'1':'0';g.value=String(r?.skill.max??0);}
    if(i<3&&r)birthValue(n,'1');if(i===3&&!after)n.value='0';n.disabled=!active||!id||fresh||(i===3&&!after);g.disabled=!active||!id;
    const line=sel.closest('.skill-line'),img=line.querySelector('img');
    img.hidden=!r;img.previousElementSibling.hidden=!!r;
    line.querySelector('.rating-pair').hidden=!r;
    if(r){
     const src='assets/mentor-atlas/'+r.skill.pic+'.gif';if(img.getAttribute('src')!==src)img.src=src;
     for(const field of [n,g]){
      const strip=field.parentElement,track=strip.querySelector('.star-track'),max=r.skill.max;
      const min=field===n&&i<3?1:0, name=field.name;
      if(track.dataset.skill!==id){
       track.dataset.skill=id;track.setAttribute('aria-label',r.title+'・'+(field===n?'目前星數':'目標星數'));
       track.innerHTML=Array.from({length:max-min+1},(_,j)=>{const v=j+min;return `<label class="rank-star${v?'':' rank-zero'}" title="${v} 星"><input type="radio" name="rating-${name}" data-star-for="${name}" value="${v}" aria-label="${v} 星"><span aria-hidden="true">${v?'★':'0'}</span></label>`;}).join('');
      }
      for(const radio of track.querySelectorAll('input')){radio.checked=radio.value===field.value;radio.disabled=field.disabled;radio.parentElement.classList.toggle('filled',+radio.value>0&&+radio.value<=+field.value);}
      strip.classList.toggle('locked',field.disabled);strip.querySelector('.rating-value').textContent=field===n&&field.disabled?(i===3&&!after?'未習得':'創角 1 星'):field.value+'/'+max;
     }
    }else{img.removeAttribute('src');for(const radio of line.querySelectorAll('[data-star-for]'))radio.disabled=true;}
    needs.push(Math.max(0,+g.value-(+n.value||0)));
    if(i===3){const info=box.querySelector('[data-teacher]');info.replaceChildren();if(r){const a=document.createElement('a');a.textContent='導師路線：'+r.skill.name;a.target='_blank';a.rel='noopener';a.href='#/entry/quest-explorer?goal='+encodeURIComponent(id)+'&view=route';info.append(a);}}
  }
  const late=!after&&e.reserve.value==='no'?needs[3]:0;
  const missing=Math.max(0,needs.reduce((a,b)=>a+b,0)-late-(+e.free.value||0))+late;
  box.querySelector('[data-build-example]').hidden=ids.some(Boolean);
  const valid=ids.every(Boolean)&&new Set(ids).size===4;
  box.querySelector('[data-budget]').textContent=valid?`尚欠 ${missing} 星 · 二轉後至少 ${after?missing:late} 星`:'已選 '+ids.filter(Boolean).length+' / 4 項技能';
  return active?{missing,late:after?missing:late}:{missing:+e.missing.value,late:+e.late.value};
 }
 // Copy the native radio value before the planner recalculates its budget on input.
 document.addEventListener('input',ev=>{const q=ev.target;if(q.matches('.star-plan [data-star-for]'))q.form.elements[q.dataset.starFor].value=q.value;},true);
 document.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-build-example]');if(!button)return;
  const f=button.form,e=f.elements; e.stage.value='0';e.deadline.value='post';e.level.value='54';e.reset.value='30';e.mode.value='repeat';e.reserve.value='no';e.free.value='0';e.min0.value='60';e.min1.value=e.min2.value='30';e.lockFirst.checked=true;e.cap.value='90';
  ['chest','sight','bow','cleric'].forEach((id,i)=>e['pick'+i].value=id);
  sync(f);[2,2,4,0].forEach((v,i)=>e['now'+i].value=String(v));
  e.level.dispatchEvent(new Event('input',{bubbles:true}));e.pick0.focus();
 });
 return {fields,sync};
})();
