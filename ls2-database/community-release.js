'use strict';
(() => {
 const db=window.LS2, records=new Map(db.records.map(r=>[r.id,r]));
 function addStoneMethod(id,{label,text,note,record}){
  const r=records.get(id);
  const at=r.stone.methods[0]?.label==='玩家版入口'?1:0;
  r.stone.methods.splice(at,0,{label,text,note,refs:[],record,action:'查看怪物條目'});
  r.facts.push([label,text]);
 }
 const spider=records.get('drop-maze-spider');
 const airDrop='正式網頁版的 1005 號地圖（隆特尼亞地下迷宮 B3）可打迷宮蜘蛛取得。記錄的設定為每次擊殺有 3% 機率掉落 1 顆。';
 addStoneMethod('air-gem',{label:'網頁版掉落',text:airDrop,record:spider.id,
  note:'2026-11-09 的正式服回報記錄 12 次擊殺、2 次實際掉落。3% 是列出的設定值，不是從 12 次樣本推算。'});
 spider.facts.push(['正式網頁版掉落',airDrop]);
 spider.summary='在隆特尼亞地下迷宮 B3 可打迷宮蜘蛛取得 AIR 魔石。舊資料另記有毛皮掉落。';
 spider.note='正式網頁版的 1005 號地圖有實際掉落 AIR 魔石的紀錄；每次擊殺的設定為 3% 掉 1 顆。此數字不適用於其他道具。';
 spider.lootNote='AIR 的掉落設定如上；毛皮掉落率未確認。';

 const elect=records.get('elect-gem');
 for(const m of elect.stone.methods.filter(m=>['怪物掉落','通緝獎賞'].includes(m.label))){
  const row=elect.facts.find(([k,v])=>k===m.label&&v===m.text);
  m.label='舊版'+m.label;
  if(row)row[0]=m.label;
 }
 addStoneMethod(elect.id,{label:'網頁版取得',text:'到魯伊涅南面的魔法森林（東 497、南 710），輸入「艾兒菲爾克」進入魔女之館購買。舊版怪物掉落及通緝賞金能否在網頁版取得，尚未確認。',
  note:'2026-11-29 的網頁版對話指向購買；提及叢林迷宮掉落時明確指原版，未提供怪物或樓層。'});
 addStoneMethod('inteli-gem',{label:'網頁版掉落回報',text:'有玩家回報紅色及綠色撒旦皆可掉落。古代遺跡 B10 是舊版的出沒位置，現行版樓層及掉落率尚未確認。',record:'drop-ruin-satan',
  note:'2026-11-29 玩家表示曾打到 5 顆，兩種顏色均會掉落是其記憶，沒有分色明細。'});
 addStoneMethod('metal-gem',{label:'網頁版掉落回報',text:'有玩家在神殿取得 METAL 魔石的回報；未指明是哪座神殿、樓層或怪物。下方祈禱巨人為舊版位置。',
  note:'2026-11-29 回覆確認有其他玩家打到，但沒有指明哪座神殿。'});
 const metal=records.get('metal-gem'),prayer=metal.stone.methods.find(m=>m.record==='drop-prayer-golem');
 const prayerFact=metal.facts.find(([k,v])=>k===prayer.label&&v===prayer.text);
 prayer.label='舊版掉落位置';
 if(prayerFact)prayerFact[0]=prayer.label;

 const bowId='weapon-bow-ice-web',giantId='drop-frozen-plain-giant';
 const bowDrop='冰原巨人（網頁版玩家掉落回報）';
 db.records.push({
  id:bowId,title:'冰之弓',kind:'item',region:'general',tag:'武器・弓',depth:'curated',status:'partial',sources:[],
  related:[giantId],droppedBy:[giantId],facts:[],
  summary:'網頁版有冰原巨人掉落冰之弓的回報。裝備能力、色階及掉落率尚未確認。',
  equipment:{id:bowId,title:'冰之弓',family:'弓'},
  acquisition:{edition:'web',methods:[{kind:'怪物掉落',text:bowDrop,link:'#/catalogue/monsters?entry='+giantId}],
   sourceNotes:['2026-11-29｜玩家回報由冰原巨人掉落，未提供確切座標、樓層或掉落率。未確認與舊表的「凍氣之弓」是同一物品。']}
 },{
  id:giantId,title:'冰原巨人',kind:'monster',region:'general',tag:'怪物掉寶',area:'冰原 · 位置未確認',
  depth:'curated',status:'partial',sources:[],related:[bowId],loot:[bowId],facts:[],
  summary:'網頁版有掉落冰之弓的玩家回報。出沒座標及掉落率尚未確認，不與舊攻略同類怪物合併。'
 });

 const promotions={
  'quest-explorer':{
   title:'二轉：目標技能導師留到最後',
   facts:[
    ['拜訪順序','先拜訪其他 18 位導師，想學的第四項技能所對應的導師留到第 19 站。'],
    ['等級要求','有 70 級辦理的回報，最低等級尚未確認。']
   ],
   notes:[
    '2026-11-03｜另一份玩家攻略記為先向導師領取試煉武器，累積約 2,000 點後回原導師領砂時鐘。尚未確認是否適用於本站的十九站流程。',
    '2026-10-25｜轉載的 Remake 攻略記有試煉武器及閃避試煉；閃避另記約 2,000 次受擊。這些試煉條件不應混入十九站路線。'
   ]
  },
  'quest-hero':{
   title:'三轉：玩家伺服器攻略與實測',
   facts:[
    ['完成條件','黑島或白島只需完成其中一線：擊敗該線首領，再與拉蘭國王交談。有 70 級辦理的回報，最低等級尚未確認。'],
    ['轉職後等級','三轉後，角色等級減半。奇數等級如何取整尚未確認。'],
    ['國王獎勵','有回報指 1,000,000 G 是定期存款，並非即時現金；領取及提款條件未確認。']
   ],
   notes:[
    '2026-11-03｜玩家攻略記錄了兩條首領路線及國王的定期存款獎勵。',
    '2026-11-21｜曾有三轉等級不變的異常回報，其後回覆表示已修正，當時尚未確認何時更新伺服器。本站採用已確認的等級減半規則。'
   ]
  }
 };
 for(const [id,guide] of Object.entries(promotions)){
  const r=records.get(id);
  r.communityPromotion={...guide,search:[guide.title,...guide.facts.flat(),...guide.notes]};
 }
 const explorer=records.get('quest-explorer');
 explorer.summary='領取砂時鐘後，在遊戲內七日之內拜訪十九位導師。將想學的第四項技能所對應的導師留到最後。';
 explorer.questPreview.condition='已升為冒險者；領取砂時鐘並在遊戲內七日內完成十九站';
 const hero=records.get('quest-hero');
 hero.questPreview.condition='已升為探險家；有 70 級辦理的回報，現行最低等級未確認';
 hero.questPreview.reward='升為勇者；光或闇之繼承者。另有 1,000,000 G 定存的回報';
 window.LS2CommunityNotes={
  promotion(r,e){
   const guide=r.communityPromotion;
   if(!guide)return '';
   return `<section class="server-promotion" aria-labelledby="server-promotion-title">
    <h2 id="server-promotion-title">${e(guide.title)}</h2>
    <dl>${guide.facts.map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>
    <details class="reference-disclosure"><summary>備註：玩家攻略與實測日期</summary><div class="reference-body"><ul>${guide.notes.map(note=>`<li>${e(note)}</li>`).join('')}</ul></div></details>
   </section>`;
  }
 };
})();
