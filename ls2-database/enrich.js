/* Merge imported factual columns without overwriting the curated records. */
(() => {
  const db=window.LS2, batch=window.LS2Catalogues;
  const canonical=s=>s.normalize('NFKC').replace(/\s/g,'');
  const findTitle=(kind,title)=>db.records.find(r=>r.kind===kind&&[r.title,...r.aliases??[]].some(n=>canonical(n)===canonical(title)));
  db.regions.general='區域未指定／通用';
  db.types.quest.label='任務';db.types.item.label='物品與裝備';db.types.system.label='系統與技能';
  for(const r of db.records) r.depth='curated';
  for(const report of batch.reports) db.sources[report.id]={name:report.name,url:report.url,note:report.fields};
  const memberships={};
  for(const row of batch.weapons){
    let r=db.records.find(r=>r.kind==='item'&&[r.title,...r.aliases??[]].some(n=>canonical(n)===canonical(row.title))&&
      (r.equipment?r.equipment.family===row.family:r.tag==='武器・'+row.family));
    if(!r){
      r={id:row.id,title:row.title,kind:'item',region:'general',tag:'武器・'+row.family,status:'archive',depth:'basic',sources:[],related:[],
         summary:'已整理舊武器表的基本欄位；取得方法與效果尚待逐項核對。',facts:[]};
      db.records.push(r);
    }
    r.equipment=row;
    if(row.id==='weapon-spear-0e6592c428'){
      r.title='平靜之槍';
      r.aliases=[...new Set([...(r.aliases??[]),row.title])];
    }
    if(/DC/.test(row.title+' '+row.stats)) r.note='原表有 DC 版本標記；不能直接當作 Online 版本已驗證數值。';
    r.sources=[...new Set([...r.sources,row.source])];
    (memberships[row.source]??=[]).push(r.id);
  }
  const placeAliases={'王都拉南城':'laran','新手道場':'unexplored-dojo','地下道入口:187,167':'dojo','地下道入口:215,103':'north-exit',
    '賽斯村':'sais','教會':'church','巴魯巴洛礦山':'mine','黃金魚人出沒地?':'gold-fish'};
  for(const row of batch.places){
    const alias=placeAliases[row.title+':'+row.xy.join(',')]??placeAliases[row.title];
    let r=alias?db.records.find(r=>r.id===alias):findTitle('place',row.title);
    if(r&&r.region!==row.region) r=null;
    // Repeated names such as magic circles and ruins identify different coordinates.
    if(r&&r.depth==='basic'&&r.xy.join(',')!==row.xy.join(',')) r=null;
    if(!r) r=db.records.find(r=>r.kind==='place'&&r.region===row.region&&r.xy?.join(',')===row.xy.join(','));
    if(!r){
      r={id:row.id,title:row.title,kind:'place',region:row.region,xy:row.xy,area:row.area,
         summary:row.closed?'舊座標表記錄的入口；當時已記為崩塌或無法進入。':'已收錄舊座標表的地名與主座標；室內地形、設施及通行條件未完成核對。',
         status:'archive',depth:'basic',sources:['wind'],related:[],facts:[],
         note:row.closed?'舊版關閉記錄，不代表現行狀態。':'座標只代表舊文記錄的位置，不等於已有可行走地圖。'};
      if(row.region==='between') r.mapId=1005;
      db.records.push(r);
    }else{
      r.area??=row.area;
      r.sources=[...new Set([...r.sources,'wind'])];
      if(row.title!==r.title) r.aliases=[...new Set([...r.aliases??[],row.title])];
      if(r.xy&&r.xy.join(',')!==row.xy.join(',')&&!r.variants?.some(v=>v.xy.join(',')===row.xy.join(','))){
        (r.variants??=[]).push({xy:row.xy,source:'wind'});r.status='conflict';
      }
    }
    (memberships.wind??=[]).push(r.id);
  }
  const relations={
    'quest-mine':[
      ['前置任務',['quest-shop']],['接取與交付',['dicks-shop']],['任務地點',['mine']],
      ['所需物品',['mining-permit']],['收集並交付',['ore']],['解鎖購買',['barbaro-sword']],['後續任務',['quest-letter']]],
    'quest-shop':[['接取與交付',['dicks-shop']],['任務物品',['shop-permit']],['蓋章地點',['serenia','kanalon','firna','rupoi','redrod','kaiwei','pike']],['後續任務',['quest-mine']]],
    'quest-letter':[['前置任務',['quest-mine']],['任務地點',['dicks-shop','laran']],['送出物品',['wife-letter']],['帶回物品',['nina-letter']]],
    'quest-adventurer':[['交付地點',['laran','reincarnation']],['尋找範圍',['nier']],['目標怪物',['gold-fish']],['需要交付',['scale']],['升階系統',['ranks']]],
    'quest-dojo':[['試煉地點',['dojo']],['通關後路線',['map-west1','quest-cross']],['道場寶箱相關',['small-blade']]],
    'quest-cross':[['前置任務',['quest-dojo']],['地下迷宮入口',['map-west1']],['乘船路線',['port','laran']],['步行路線',['manor','map-sea']]],
    'ore':[['取得地點',['mine']],['用於任務',['quest-mine']],['交礦後解鎖購買',['barbaro-sword']]],
    'scale':[['掉落怪物',['gold-fish']],['用於任務',['quest-adventurer']],['交付地點',['reincarnation']]]
  };
  db.relations=relations;
  db.coverage=batch.reports.map(r=>({...r,ids:[...new Set(memberships[r.id])]}));
  db.updated=batch.checkedAt;
  db.gaps={
    place:'已擴充七個分區的主座標。室內設施、別名與副座標未全部對照。',
    map:'可互動的只有地下迷宮五層及海底隧道；其他地圖尚未完成。',
    quest:'目前只整理七條新手相關任務；大陸主線、進階升階與活動任務待補。',
    item:'六類武器已匯入基本欄位；防具、飾品、完整掉落與套裝效果仍待補。',
    monster:'目前只有三筆已整理記錄；完整怪物、賞金首、能力與掉落表待補。',
    system:'目前只有六項入門系統；完整技能、言靈與魔法配方待補。'
  };
})();
