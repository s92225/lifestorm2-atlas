'use strict';
(() => {
 const labels=Object.freeze({ice:'冰系魔法',fire:'火系魔法',lightning:'雷系魔法',all:'全抗性',unknown:'屬性未確認'});
 const options=[
  ['','不限抗性'],['recorded','有抗性記錄'],['ice','冰系魔法'],['fire','火系魔法'],['lightning','雷系魔法'],
  ['ice-tested','冰系魔法（玩家實測）'],['fire-tested','火系魔法（玩家實測）'],['all','全抗性（舊表）'],['unknown','屬性未確認']
 ];
 // Match the player report to catalogue IDs. Do not assign a tested value by keyword.
 const ice=new Map([
  ['armor-1-bd8cfe74a1',['聖袍',10]],['armor-2-70b4989972',['冰盾',10]],
  ['armor-4-d32457d3d9',['冰鞋',10]],['armor-5-1e5bb5ac08',['冰披',10]],
  ['armor-3-edccbe9cdd',['水晶盔',5]],['armor-4-1cc55621c3',['水晶鞋',5]],
  ['armor-2-d1b9b87533',['水晶盾',5]],['weapon-spear-779c4c2492',['水晶槍',5]],
  ['weapon-staff-8d18375fa6',['天使杖',5]],['weapon-sword-377df1aceb',['冰劍',5]]
 ]);
 const icePending=[
  ['冰袍',10,'未找到同名條目，不直接對應「冰甲」。'],
  ['冰杖',10,'「冰之杖」和「寒冰之杖」都有冰抗記錄，尚未確認實測的是哪一支。'],
  ['冰槍',10,'可能是「凍氣槍」，物品全名待確認。'],
  ['神殿披風',5,'尚未核對原表對應的披風名稱。']
 ];
 const fire=new Map([
  ['armor-5-6987d90907',['赤披',10]],['armor-1-bd8cfe74a1',['聖袍',10]],
  ['armor-3-edccbe9cdd',['水晶盔',5]],['armor-4-1cc55621c3',['水晶鞋',5]]
 ]);
 const firePending=[['炎杖',10,'「炎之杖」和「暴炎之杖」都有火抗記錄，尚未確認實測的是哪一支。']];
 const measured={ice,fire};
 const names=new Map(window.LS2.records.map(r=>[r.id,r.title]));
 function example(type,skill,gearIds,pending,observation){
  const gear=gearIds.map(id=>{
   const value=measured[type].get(id);
   return value?[names.get(id),value[1]]:[id+'（名稱待核對）',pending.find(([name])=>name===id)[1]];
  });
  const skillPercent=50,gearPercent=gear.reduce((sum,[,percent])=>sum+percent,0);
  return {type,skill,pending,observation,skillPercent,gearPercent,total:skillPercent+gearPercent,gear};
 }
 const reports=[
  example('ice','對冰系魔法增強',
   ['weapon-sword-377df1aceb','armor-2-70b4989972','armor-3-edccbe9cdd','armor-1-bd8cfe74a1','armor-4-d32457d3d9','armor-5-1e5bb5ac08'],
   icePending,'玩家實測被冰原企鵝的冰系魔法擊中時，沒有扣血或傷害數字；其他冰系魔法及版本未核對。'),
  example('fire','對炎系魔法增強',
   ['armor-5-6987d90907','炎杖','armor-1-bd8cfe74a1','armor-3-edccbe9cdd','armor-4-1cc55621c3'],
   firePending,'炎強的 50% 按本次回報的總減免推算。此配裝為火傷減免 90%，並非完全免疫；尚未確認可達 100% 火傷減免的配裝。')
 ];
 const legacyKeys={'冰':'ice','火':'fire','雷':'lightning','全':'all','':'unknown'};
 const cache=new WeakMap();
 function forItem(r){
  if(!r.equipment)return [];
  if(cache.has(r))return cache.get(r);
  const result=[];
  for(const [type,items] of Object.entries(measured)){
   const tested=items.get(r.id);
   if(tested)result.push({type,change:'up',percent:tested[1],reportedName:tested[0]});
  }
  for(const [kind,value] of r.acquisition?.notes??[]){
   if(kind!=='抗性')continue;
   for(const [,element,sign] of value.matchAll(/([全火冰雷]?)抗性(提高|降低)/gu)){
    const type=legacyKeys[element],change=sign==='提高'?'up':'down';
    if(result.some(m=>m.type===type&&m.change===change))continue;
    result.push({type,change,percent:null});
   }
  }
  cache.set(r,result);
  return result;
 }
 function matches(r,value){
  const rows=forItem(r);
  if(!value)return true;
  if(value==='recorded')return rows.length>0;
  if(value.endsWith('-tested'))return rows.some(v=>v.type===value.slice(0,-7)&&v.percent!==null);
  return rows.some(v=>v.type===value&&v.change==='up');
 }
 const compact=r=>r.percent!==null?`${labels[r.type]}傷害 −${r.percent}%`:
  `${r.type==='unknown'?'抗性（屬性未確認）':labels[r.type]+(r.type==='all'?'':'抗性')}${r.change==='up'?'提高':'降低'}`;
 const terms=r=>forItem(r).flatMap(row=>{
  const element=labels[row.type][0];
  return [labels[row.type],compact(row),row.reportedName??'',row.percent!==null?`${element}抗 ${element}傷減免 玩家實測`:''];
 });
 window.LS2Resistance={labels,options,forItem,matches,compact,terms,reports};
})();
