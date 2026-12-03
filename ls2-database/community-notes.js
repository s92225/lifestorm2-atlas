'use strict';
(() => {
 const db=window.LS2, records=new Map(db.records.map(r=>[r.id,r]));
 const server='586907888644128777', guides='1572254440704970793', chat='586907889197645828';
 const sources={
  'community-nina':[guides,'1575938454821404865','妮娜宅邸','2026-11-28'],
  'community-akka-shop':[guides,'1576154766805962768','艾卡神殿商店口令','2026-11-28'],
  'community-witch-shop':[guides,'1576259104538759299','魔女之館入口及口令','2026-11-28'],
  'community-air-ice':[guides,'1572265430515580928','風珠與冰珠地圖','2026-11-17'],
  'community-white-tower-boots':[chat,'1576515602301063259','白之塔 14 樓龍騎士掉鞋回報','2026-11-29']
 };
 for(const [id,[channel,message,title,date]] of Object.entries(sources)){
  db.sources[id]={name:'玩家伺服器回報｜'+title,short:'玩家回報 · '+date,note:date+'；Discord 原帖可能須登入。',
   url:`https://discord.com/channels/${server}/${channel}/${message}`};
 }
 const cite=(r,...ids)=>{r.sources=[...new Set([...r.sources,...ids])];};
 const nina='在拉蘭城的妮娜宅邸（東 662、南 1226）找妮娜。';
 const letter=records.get('quest-letter');
 letter.steps[1]='前往拉蘭城的妮娜宅邸（東 662、南 1226），把信交給妮娜並取得回信。';
 letter.facts.push(['妮娜宅邸','拉蘭城 · 東 662、南 1226（玩家伺服器）']);
 cite(letter,'community-nina');
 const reply=records.get('nina-letter');
 reply.summary='在拉蘭城的妮娜宅邸交付迪克夫人的信後取得。'+nina;
 cite(reply,'community-nina');

 const witchRecord='wind-grenia-598-451';
 const witch=records.get(witchRecord);
 const witchAccess='到魯伊涅南面的魔法森林（東 497、南 710），輸入「艾兒菲爾克」。';
 const templeAccess='在艾卡神殿商店輸入「艾卡羅斯艾力歐斯」。';
 witch.summary=witchAccess+'這是玩家伺服器的魔石商店入口；此條目所附地圖是舊版地點。';
 witch.facts.unshift(['玩家伺服器入口',witchAccess],['舊版地標','東 598、南 451；不要用作目前入口。']);
 cite(witch,'community-witch-shop');
 const templeStones=new Set(['blaze-gem','life-gem','air-gem','ice-gem']);
 for(const r of db.records.filter(r=>r.stone&&r.related.includes(witchRecord))){
  const hasTemple=templeStones.has(r.id);
  const refs=['community-witch-shop',...(hasTemple?['community-akka-shop']:[])];
  const access={label:'玩家版入口',text:witchAccess+(hasTemple?' '+templeAccess:'')+'現售品項及價格未逐件核對。',refs};
  r.stone.methods.find(m=>m.label==='店舖購買').label='舊版店舖';
  r.stone.methods.unshift(access);
  r.stone.maps=r.stone.maps.map(m=>m.place===witchRecord?{...m,label:'查看舊版魔女之屋地面圖'}:m);
  r.facts.unshift([access.label,access.text]);
  cite(r,...refs);
  if(r.id==='air-gem'||r.id==='ice-gem'){
   const drop=r.stone.methods.find(m=>m.label==='怪物掉落');
   drop.refs.push('community-air-ice');
   cite(r,'community-air-ice');
  }
 }

 const boots=db.records.find(r=>r.armor&&r.title==='精靈之靴');
 if(boots){
  boots.note='玩家伺服器有白之塔 14 樓龍騎士掉鞋的回報，但尚未核對掉落品名，不能確認是精靈之靴。';
  cite(boots,'community-white-tower-boots');
 }

 const promotions={
  'quest-adventurer':{
   title:'一轉：玩家伺服器攻略',
   facts:[
    ['交付道具','帶 1 片光輝魚鱗，到拉蘭城輪迴之間交給神官。'],
    ['等級要求','有 70 級辦理的回報，最低等級尚未確認。']
   ],
   notes:['2026-11-03｜玩家攻略記為 70 級及 1 片光輝魚鱗。舊版門檻另列，不應套用到玩家伺服器。']
  }
 };
 const first=records.get('quest-adventurer');
 first.communityPromotion={...promotions[first.id],search:promotions[first.id].facts.flat()};
 records.get('quest-adventurer').questPreview.condition='見習生；交付 1 片光輝魚鱗；玩家伺服器最低等級未確認';
})();
