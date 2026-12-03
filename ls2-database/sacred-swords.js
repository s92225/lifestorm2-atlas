'use strict';
(() => {
 const db=window.LS2, media=window.LS2Media;
 const source='sacred-swords', base='https://omega.idv.tw/gif/LIFESTORM2/%E7%A5%9E%E5%85%B5%E5%88%A9%E5%99%A8I/', page=base+'gee.htm';
 db.sources[source]={name:'樂園聖門網・神兵利器｜劍',url:page};
 const byId=new Map(db.records.map(r=>[r.id,r]));
 const include=(arr,value)=>{if(!arr.includes(value))arr.push(value);};
 const conflicts={
  'short-sword':'同一件 ATK +5 裝備，圖鑑稱「短劍」，這份舊表稱「長劍」。不要與拉蘭販售的 ATK +32 長劍混淆。',
  'long-sword':'這份舊表把拉蘭販售的 ATK +32 長劍稱為「寬劍」；它另有一件同名「長劍」，能力是 ATK +5。',
  'weapon-sword-09c11bf853':'這份舊表的「短劍」是 ATK +4 劍士初始裝備，圖鑑稱「短刀」；不是鬼小僧持有的 ATK +5 短劍。'
 };
 const kinds={G:'購買',C:'寶箱',E:'賞金交換',I:'初始裝備',U:'入手未確認'};
 for(const [id,title,rank,price,stats,sprite,onlySword,finds] of window.LS2SacredSwords){
  const image=sprite?{src:'assets/sacred-swords/'+sprite,width:40,height:40,page,url:base+'gee_files/'+sprite,source}:null;
  let r=byId.get(id);
  if(!r){
   r={id,title,kind:'item',tag:'武器・劍',region:'general',status:'archive',depth:'curated',sources:[],related:[],facts:[],equipment:{id,title,family:'劍',source,stats:stats==='無'?null:stats,price}};
   byId.set(id,r);db.records.push(r);
  }
  if(image&&!media.entries[r.equipment.id])media.entries[r.equipment.id]=image;
  include(r.sources,source);
  if(r.title!==title&&!['short-sword','weapon-sword-09c11bf853'].includes(id))include(r.aliases??=[],title);
  const methods=finds.map(([kind,arg,who,where])=>{
   if(kind!=='D'){
    const link=who&&byId.has(who)?'#/entry/'+who:null;
    return {kind:kinds[kind],text:arg??'舊資料未確認入手途徑。',link};
   }
   let m=byId.get(arg);
   if(!m){
    m={id:arg,title:who,kind:'monster',region:'general',tag:'怪物掉寶',area:where,depth:'curated',status:'archive',sources:[],related:[],facts:[['地點',where]],summary:where+'。舊攻略收錄其持有的物品；掉落率未確認。'};
    byId.set(arg,m);db.records.push(m);
   }
   if(m.kind!=='monster')throw new Error('Sword source must be a monster: '+arg);
   include(m.loot??=[],r.id);include(r.droppedBy??=[],m.id);include(m.related,r.id);include(r.related,m.id);include(m.sources,source);
   return {kind:'怪物掉落',text:who+' · '+where,link:'#/catalogue/monsters?entry='+m.id};
  });
  r.acquisition={title,rank,onlySword,image,methods,notice:conflicts[id]};
  if(r.depth==='basic')r.depth='curated';
  if(!r.summary||r.summary.includes('尚未整理')||r.summary.includes('基本欄位')){
   r.summary=methods.map(m=>m.kind==='入手未確認'?m.text:m.kind+'：'+m.text).join(' ');
  }
 }
})();
