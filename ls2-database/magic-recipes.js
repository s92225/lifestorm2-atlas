'use strict';
(() => {
 const db=window.LS2, data=window.LS2RecipeData, base='https://omega.idv.tw/gif/LIFESTORM2/';
 db.sources['recipe-legend']={name:'天魂｜魔石圖例',url:base+'ls2_soul/magic.htm',note:'以石名核對合成表 GIF 縮寫。'};
 db.sources['recipe-controls']={name:'卡哇伊樂園｜魔法視窗操作',url:base+'ls2-newtokyo/005.html',note:'排列正確會顯示法術名；未交代能否交換每個位置。'};
 db.sources['recipe-sauwima-tw']={name:'沙威馬｜論壇備份（同表）',url:base+'mastone/mastone.htm',note:'同香港鏡像的 69 列相符，不作獨立佐證。'};
 for(const [key,[name,path]] of Object.entries(data.sources))
  db.sources[key]={name,url:base+path,note:key==='recipe-sauwima'?'香港鏡像及台灣備份為同一份表格。':'只收錄舊合成表所列石位，未作遊戲內實測。'};

 const sourceNote={
  '0101':'第三格有三種記錄，分別為 LIGHT、LIFE 或 AIR。尚未確認哪一種有效。',
  '0402':'天魂未列 LIFE；其餘三份記錄在第二格列有 LIFE。',
  '0108':'沙威馬以「雷神術」為名，首格列為 ICE；尚未確認與「雷神」為同一法術。',
  '0217':'沙威馬的「放射黑暗術」在中段列出兩顆 EVIL；尚未確認與「暗闇煙火」為同一法術。'
 };
 const conflictSummary={
  '0101':'共需三顆魔石。前兩格均為 LIFE；第三格未確認。',
  '0402':'依序放入 HOLY、INTELI、METAL；是否須在 HOLY 後加一顆 LIFE 未確認。',
  '0108':'共需四顆魔石。首格通常為 ELECT，另一記錄為 ICE；是否屬同一法術未確認。其後三格依次為 EVIL、DEATH、AIR。',
  '0217':'共需六顆魔石，第三格可能為 LIGHT 或 EVIL；兩種記錄是否屬同一法術未確認。'
 };
 const orderPair={'0208':'0218','0218':'0208'};
 const records=[], byStone=Object.fromEntries(Object.values(data.legend).concat('force').map(k=>[k,[]]));
 const toCodes=s=>Array.from(s,c=>data.legend[c].toUpperCase());
 for(const [number,[group,title,rows]] of Object.entries(data.recipes)){
  const id='recipe-'+number, variants=new Map();
  for(const [source,label,sequence,mp] of rows){
   if(!variants.has(sequence))variants.set(sequence,{gems:toCodes(sequence),observations:[]});
   variants.get(sequence).observations.push({source,label,mp});
  }
  const compositions=Array.from(variants.values());
  const stones=[...new Set(compositions.flatMap(v=>v.gems))];
  const aliases=[...new Set(rows.map(([,label])=>label).filter(s=>s!==title&&s!=='翻不出來'))];
  const groupName=data.groups[group];
  const order=orderPair[number]?'evidence':compositions.every(v=>new Set(v.gems).size===1)?'identical':'recorded';
  const mps=[...new Set(rows.map(v=>v[3]))];
  const r={
   id,title,kind:'system',region:'general',tag:groupName+'系',depth:'curated',status:'archive',aliases,
   summary:conflictSummary[number]??('按順序放入 '+compositions[0].gems.join(' → ')+'。'),
   recipe:{number,group,groupName,variants:compositions,stones,order,mps,orderPair:orderPair[number]??null,note:sourceNote[number]??null},
   facts:compositions.map((v,i)=>['原表排列'+(compositions.length>1?' '+(i+1):''),v.gems.join(' → ')]),
   related:stones.map(s=>s.toLowerCase()+'-gem'),
   sources:[...rows.map(v=>v[0]),...(rows.some(v=>v[0]==='recipe-sauwima')?['recipe-sauwima-tw']:[]),'recipe-legend','recipe-controls']
  };
  records.push(r);
  for(const stone of stones)byStone[stone.toLowerCase()].push(r);
 }
 const count=records.length;
 const system=db.records.find(r=>r.id==='magic-gems');
 system.summary='使用魔石組合可合成魔法。本圖鑑收錄 '+count+' 招配方；FORCE 用於特定召喚卡，目前沒有已確認的魔法配方使用 FORCE。';
 system.facts=[...system.facts,['已對照配方',count+' 招']];
 db.records.push(...records);
 for(const r of records)db.relations[r.id]=r.related;
 window.LS2Recipes={count,records,byStone};
})();
