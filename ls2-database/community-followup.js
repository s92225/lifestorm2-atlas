'use strict';
(() => {
 const db=window.LS2,byId=new Map(db.records.map(r=>[r.id,r]));
 const demon=byId.get('drop-time-demon'),oldBow=byId.get('weapon-bow-9d120de33f');
 const bowId='weapon-bow-bursdeer-web';
 demon.loot.push(bowId);
 demon.related.push(bowId);
 oldBow.related.push(bowId);
 db.records.push({
  id:bowId,title:'傳說之弓布爾斯迪爾',kind:'item',region:'general',tag:'武器・弓',
  aliases:['傳說之弓・布爾斯迪爾','傳說弓'],status:'partial',depth:'curated',sources:[],
  related:[demon.id,oldBow.id],droppedBy:[demon.id],facts:[],
  summary:'網頁版角色截圖列出 ATK +68、DEF −20。取得者回報由時空城的「魔」掉落；掉落率未確認。',
  equipment:{id:bowId,title:'傳說之弓布爾斯迪爾',family:'弓',stats:'ATK+68 DEF-20'},
  acquisition:{edition:'web',methods:[{kind:'怪物掉落回報',text:'時空城・魔',link:'#/catalogue/monsters?entry='+demon.id}],
   notice:'取得者表示由「魔」掉落，掉落率尚未確認。',
   sourceNotes:['2026-11-29｜玩家截圖可核對物品名稱和能力，掉落怪物則由同一玩家說明。',
    '舊表另有同一怪物掉落的 Blue steel（ATK +51、DEF −20）。名稱及攻擊值不同，尚未確認是否為同一物品的不同版本。']}
 });

 const metal=byId.get('metal-gem'),report=metal.stone.methods.find(m=>m.label==='網頁版掉落回報');
 const metalFact=metal.facts.find(([k,v])=>k===report.label&&v===report.text);
 report.text='網頁版有玩家指出，可經無限之間前往艾卡神殿的浮遊之間找 METAL 魔石。現行版的掉落怪物與機率未確認；祈禱巨人為舊版記錄。';
 report.note='2026-11-29｜同一討論先確認有人在神殿取得，後續回覆補上浮遊之間及無限之間；未有完整走法或掉落畫面。';
 if(metalFact)metalFact[1]=report.text;
 metal.stone.maps.unshift({route:'archive-akka-4',label:'查看浮遊之間舊圖'});

 const space=byId.get('space-gem');
 const spaceLead='待確認線索：玩家曾提及在艾卡神殿無限之間附近打空間魔石，但未提供怪物名稱、掉落畫面或確切位置。';
 space.stone.note=[space.stone.note,spaceLead].filter(Boolean).join(' ');

 db.records.push({
  id:'quest-giant-chamber',kind:'quest',title:'巨人之間：入場線索',region:'between',
  tag:'探索支線',depth:'curated',status:'partial',sources:[],related:[],
  aliases:['巨人鑰匙','小金','金色巨人','銀巨人'],
  summary:'早期 Remake 玩家記錄：先打銀巨人取得巨人鑰匙，再使用羽毛前往巨人之間。網頁版能否沿用這套流程尚未確認。',
  questPreview:{condition:'早期 Remake：巨人鑰匙及羽毛；網頁版未確認',reward:'可進入巨人之間；並非已確認的網頁版支線'},
  facts:[
   ['早期 Remake 入場時間','有玩家記錄每次入場 15 分鐘；網頁版未確認。'],
   ['費用未確認','一則回報記為 10,000 G，另有回覆稱向長老可免費入場。尚未確認是否為不同入口或條件。'],
   ['仍待核對','羽毛的確切名稱、用法、取得方式及現行入場所需階級。']
  ]
 });
})();
