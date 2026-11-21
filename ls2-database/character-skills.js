'use strict';
(() => {
 const db=window.LS2, {stops}=window.LS2MentorGuide;
 const roster=new Map(db.records.find(r=>r.id==='quest-explorer').mentors.map(row=>[row[0],row]));
 // Star levels are skill ranks, not character levels. Do not interpolate missing modifiers.
 const weapon=(name)=>['武器專長',8,'使用'+name+'時，攻擊力及命中率提高。','只適用於相應的武器；各星級的加成數值未確認。'];
 const element=(name)=>['屬性專長',8,'提高'+name+'屬性攻擊的威力，並減少受到的'+name+'屬性傷害。','此技能強化屬性，不是可獨立施放的法術。每星的增幅未確認。'];
 const skills={
  sight:['探索',5,'在地圖上辨認附近的目標，並看清迷宮牆壁。星級越高，可辨認的目標種類越多。','', ['靈魂（水藍色）','金錢（黃色）','物品（紫色）','玩家（綠色）','敵人（紅色）']],
  identify:['探索',4,'辨識物品與靈魂。隨星級提升，可查看的物品資料也會增加。','',['查看物品名稱','查看能力加成','辨識靈魂','查看價格及物品簡介']],
  chest:['攜帶與交易',8,'增加隨身道具欄的容量，適合需要攜帶補給品的長途行程。','基本容量為 8 格，每星增加 4 格，八星時共有 40 格。'],
  merchant:['攜帶與交易',8,'向商店買入時支付較低的價錢，賣出時可獲較高的價錢。','買價和賣價是兩個不同數值；各星級的確實折扣未確認。'],
  heal:['治療',8,'解除異常狀態，高星級時還可復活角色。需要處理的狀態決定了所需星級。','',['解毒','解除麻痺','解除沉默','解除石化','解除失明','解除混亂','復活，恢復至 1 HP','復活，恢復全部 HP']],
  cleric:['施法',4,'可用魔法恢復生命及解除異常狀態，也可使用冰、雷系攻擊法術。','僧侶不能使用 EVIL 或 DEATH 魔石。這是施法限制，不是治療師的星級效果。'],
  mage:['施法',4,'消耗 MP 施放攻擊魔法。可用法術受技能等級及角色階級限制。','魔法師不能使用 LIFE 或 HOLY 魔石。'],
  fire:['攻擊',8,'發射火球，不消耗 MP。星級影響發射方式。','單數星級發射一枚火球，雙數星級以扇形發射三枚。'],
  dodge:['防禦',8,'降低敵人物理攻擊命中的機會。','提升星級可加強閃避效果，但不能藉此避開魔法攻擊。'],
  ferry:['交流',8,'擴大角色說話時可被聽見的範圍。','在句末加入驚嘆號可擴大傳聲範圍；每升一星可多用一個驚嘆號。'],
  monk:weapon('空手或爪'),sword:weapon('劍'),bow:weapon('弓'),spear:weapon('槍'),axe:weapon('斧'),wand:weapon('杖'),
  flame:element('炎'),ice:element('冰'),thunder:element('雷')
 };
 const aliases={sword:['劍士'],bow:['弓箭手'],axe:['斧頭戰士'],wand:['杖使','魔杖者'],fire:['吐火'],identify:['鑑定'],ferry:['巨大聲響','巨大的聲音'],flame:['炎屬性強'],ice:['冰屬性強'],thunder:['雷屬性強']};
 for(const [goal,[group,max,summary,description,levels]] of Object.entries(skills)){
  const stop=stops[goal], row=roster.get(stop.skill),id=goal==='sight'?'clairvoyance':'skill-'+goal;
  let r=db.records.find(x=>x.id===id);
  if(!r){r={id,title:stop.skill,kind:'system',region:'general',status:'archive',depth:'curated'};db.records.push(r);}
  Object.assign(r,{summary,tag:group,aliases:[...new Set([...(r.aliases??[]),...(aliases[goal]??[])])],
   skill:{goal,max,description,levels,name:row[1],place:stop.place,when:stop.time??row[3],pic:stop.pic},
   facts:[['最高星級',max+' 星'],['二轉導師',row[1]],['地點',stop.place]],
   related:[...new Set([...(r.related??[]),'quest-explorer','creation'])],
   sources:[...new Set([...(r.sources??[]),'kimo','kimo-ranks','dock-ranks'])]});
 }
})();
