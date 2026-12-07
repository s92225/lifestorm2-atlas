/* Reconcile imported historical pins with the public web game's map headers. */
(() => {
 'use strict';
 const db=window.LS2, world=window.LS2WorldData;
 const islandId='wind-grenia-363-250',templeId='wind-grenia-161-98',houseId='snow-diviner-house';
 const game='https://retrogamedeck.com/lifestorm2/play/assets/maps/';
 const sources={
  'game-grenia-1600':{name:'現行遊戲：葛莉尼亞 #1600',url:game+'1600-743aa63f6aa512c2451b7f4cc64817abb7c0c95a0908af3bf9167f9a29703dcf.json',note:'公開地圖設定；黑門觸發格未附落點。'},
  'game-black-island':{name:'現行遊戲：黑之島 #402',url:game+'402-7286c33ce7fc47b46ea3e6d033c9b08f1dbf448fa3778f39defe635226f3f6d6.json',note:'公開地圖設定；列出黑之神殿南翼 B1 的入口範圍與落點。'},
  'game-black-temple':{name:'現行遊戲：黑之神殿南翼 B1 #9000',url:game+'9000-119fa204020083dfb4d44ab319c72f1b1dce4232079e7f434465e72411f1c844.json',note:'公開地圖設定；列出回到黑之島的出口及落點。'},
  'game-snow-house':{name:'現行遊戲：雪之占卜師之家 #1545',url:game+'1545-2fd6ae1630a01529837d87625d54d8ad0101fc8bc9c87a1de8b58bc07f4f7684.json',note:'圖號與場景名稱相符；公開目錄未列出指向室內的入口。'},
  'old-black-coordinates':{name:'精靈聯盟：黑之島舊座標',url:'https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/map.html',note:'島上舊位置，不是葛莉尼亞入口。'},
  'old-snow-house':{name:'卡哇伊樂園：冰原舊版小屋',url:'https://omega.idv.tw/gif/LIFESTORM2/ls2-newtokyo/052.html',note:'救國篇的舊地點；現行入口未核實。'},
 };
 const gate={mapId:1600,xy:[181,697],href:'#/maps?region=grenia&mark=black-gate',status:'現行觸發格已核對；實際落點與開門條件未核實。'};
 const temple={mapId:402,tiles:[[267,70],[267,71],[267,72]],to:{mapId:9000,xy:[27,7]},back:{from:[27,5],to:[270,71]}};
 const xy=([x,y])=>'東 '+x+'／南 '+y;
 const templeTiles=xy(temple.tiles[0])+'–'+temple.tiles.at(-1)[1];
 const islandHref='#/entry/'+islandId,templeHref='#/entry/'+templeId,houseHref='#/entry/'+houseId;
 Object.assign(db.sources,sources);
 db.regions['black-island']='黑之島';
 db.statuses['map-data']='現行公開地圖資料';
 const island=db.records.find(r=>r.id===islandId),shrine=db.records.find(r=>r.id===templeId);
 // Preserve entry bookmarks; never reuse the mistakenly projected #1600 crops.
 delete world.places[islandId];
 delete world.places[templeId];
 delete island.xy;
 Object.assign(island,{region:'black-island',mapId:402,area:'獨立地圖',status:'map-data',
  summary:'黑之島是獨立地圖 #402，不是葛莉尼亞的一處地標。葛莉尼亞黑門的觸發格已核對，不能由此推定登島落點。',
  note:'舊攻略把島上的門記在東 365／南 249；公開 #402 設定沒有把該格列作觸發點。',
  aliases:['黑島','黑門','時空門'],sources:['game-black-island','game-grenia-1600','old-black-coordinates'],
  facts:[['葛莉尼亞黑門','#1600 '+xy(gate.xy)],['入門落點及條件',gate.status],['黑之神殿入口','#402 '+templeTiles]],related:[templeId,'quest-hero']});
 Object.assign(shrine,{region:'black-island',mapId:402,xy:temple.tiles[1],area:'黑之島地面 · 南翼入口',status:'map-data',
  summary:'現行公開資料：由黑之島 #402 '+templeTiles+'進入黑之神殿南翼 B1 #9000，落在'+xy(temple.to.xy)+'。',
  note:'東 161／南 98 是舊攻略在黑之島上的位置；既不是葛莉尼亞入口，也不是現行公開資料列出的觸發格。',
  aliases:['黑之神殿南翼','黑神殿','9000'],sources:['game-black-island','game-black-temple','old-black-coordinates'],
  facts:[['地面完整觸發範圍','#402 '+templeTiles],['進殿落點','#9000 '+xy(temple.to.xy)],['出殿回島','#9000 '+xy(temple.back.from)+' → #402 '+xy(temple.back.to)]],related:[islandId,'quest-hero']});
 db.records.push({id:houseId,title:'雪之占卜師之家',kind:'place',region:'grenia',mapId:1545,area:'席爾威村以西 · 歷史記錄',status:'archive',depth:'curated',
  aliases:['冰原小屋','雪原客棧','雪之占卜師','1545'],
  summary:'現行 #1545 確為雪之占卜師之家。舊攻略把外面的小屋記在葛莉尼亞 #1600 東 68／南 378；你不能把這個舊位置當作目前可入屋的入口。',
  note:'現行 #1600 該處沒有原屋圖塊；公開地圖目錄沒有列出前往 #1545 的轉圖。室內圖存在不等於有入口。',
  facts:[['舊版小屋位置','#1600 東 68／南 378'],['室內地圖','#1545 雪之占卜師之家'],['現行入口','未核實；不在互動地圖加傳送點。']],
  sources:['old-snow-house','game-snow-house','game-grenia-1600'],related:[]});
 window.LS2IceBlack={islandId,templeId,houseId,islandHref,templeHref,houseHref,gate,temple,templeTiles,xy,sources};
})();
