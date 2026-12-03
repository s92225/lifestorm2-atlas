'use strict';
(()=>{
 const db=window.LS2,media=window.LS2Media,base='https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/004/';
 for(const [i,f] of ['鎧服','盾','頭盔','靴','裝飾品','戒指'].entries())db.sources['armor-'+(i+1)]={name:'風之樂園｜防具・'+f,url:base+'004b-'+(i+1)+'.html'};
 db.sources['dock-helm']={name:'遊戲碼頭｜頭盔',url:'https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/lseq7.html'};
 for(const {art,...eq} of window.LS2Armor){
  const r={id:eq.id,title:eq.title,kind:'item',region:'general',equipment:eq,armor:true,tag:'防具・'+eq.family,status:'archive',depth:'basic',sources:[eq.source],related:[],facts:[],summary:'舊版防具表收錄。此條目尚未整理取得途徑。'};
  if(art)media.entries[r.id]=art;
  if(eq.version)r.note='原表標為 DC 版本；Online 版本未確認。';
  if(eq.title==='鋼之盔'){r.sources.push('dock-helm');r.status='conflict';r.facts.push(['防禦','DEF+15（遊戲碼頭）；DEF+18（風之樂園）']);eq.stats='DEF+15 或 +18（未確認）';}
  db.records.push(r);
 }
 // Each association was read in the item's own source row. Do not infer drops across a set.
 const groups=[
 ['black-dragon','黑龍','火山','賢者之弓|賢者之爪|賢者之槍|賢者之鎧|祝福的緞帶'],
 ['silver-dragon','銀龍','白之塔 14 樓','精靈之弓|精靈之爪|精靈之槍|精靈之鎧'],
 ['ruin-satan','撒旦','古代遺跡最下層','破魔之弓|忍者護手|古代的槍|米斯里魯盾|米斯里魯鞋|@inteli-gem'],
 ['time-demon','魔','時空城','Blue steel|奈基亞賈克斯|火燄鞋'],
 ['time-horn','角','時空城','重型塔盾'],['time-ghost','鬼','時空城','夜叉之盔'],
 ['ice-carrier','LUCK CARRIER','冰之洞窟','聖袍|戰鬥洋裝|MIRA HELM'],
 ['ice-trooper','冰雪巨人兵','法爾拉修洞窟','水晶槍弓|水晶槍'],
 ['ice-hidoun','冰靈 HIDOUN','冰之碉堡 B4','米斯里魯盔|@holy-gem'],
 ['ice-hidoran','冰靈 HIDORAN','冰之洞窟 B4','紅斗蓬|多拉恩奇萊薩'],
 ['gate-guard','探索之門守衛','探索之門','DEVIL之盔|魔鞋'],
 ['dragon-knight','龍騎士','火山','精靈之盾|精靈之靴'],
 ['dragon-fighter','龍戰士','火山','賢者之盾|賢者的足甲'],
 ['silver-giant','白銀巨人兵','黑之神殿 8 樓','MIRA盾|米拉靴子'],
 ['blue-dragon','藍龍','火山','蛇腹槍|女神的TEIARA'],
 ['red-dragon','紅龍','火山','天使帽'],['isle-red','紅龍（白之島）','白之島','精靈的胸甲'],
 ['green-dragon','綠龍','火山','綠BERA'],['tiger-dragon','虎龍','火山','精靈之盔'],
 ['sand-mummy','米拉男','沙漠','火炎爪|修羅之爪'],['dry-bone','乾骨兵','沙漠','炎之杖|火燄槍'],
 ['dry-mage','乾骨魔道','沙漠','火燄之袍'],['dry-sword','乾骨劍兵','沙漠','火燄甲'],
 ['haka-giant','困惑巨人','艾卡神殿','甲冑|METAL HELM'],
 ['pg001','PG-001-0','欺瞞神殿','瑪魯貝里克'],['legion','雷基歐恩','哥安山脈','血之爪|血之槍'],
 ['thief','GOBU THIEF','地下神殿','真實頭盔'],['monster-orc','歐庫','地點未確認','吹箭'],
 ['jungle-makara','MAKARA','叢林','妖精之服'],['grave-skeleton','骷髏','拉蘭西面墓場','袈裟'],
 ['temple-storm','暴風','黑之神殿','暴風盾'],['santa','聖誕老人','聖誕活動期間','聖誕袍|TONAKAI盾|聖誕帽|聖誕鞋|聖誕老公公的手'],
 ['cerberus','地獄三頭犬','拉蘭城事件','黑陽炎'],['dark-beast','邪惡野獸','黑之神殿','獸胸甲'],
 ['prayer-golem','祈禱巨人','艾卡神殿浮遊之間','@metal-gem'],['zombie-king','殭屍王','賽斯城附近・阿魯達那王之墓','@elect-gem'],
 ['shining-slime','發光的史萊姆類敵人','NARU 之村附近・密林遺跡 5F','@light-gem'],
 ['white-tower-rufuasu','光之支配者魯法斯（RUFUASU）','白之塔 15F','@space-gem'],
 ['frost-golem','艾斯葛雷姆','希魯溫附近','凍氣之弓'],['ice-lizard','冰結龍人','冰洞窟','米斯理魯之弓'],
 ['glass-beast','glassbeast','威斯塔村周圍','殺手之爪'],['forest-saur','弗雷斯特 撒烏爾','威斯塔村北部森林','鉤爪'],
 ['hellflam','hellflam','史文迪洞窟','凍氣槍'],['beast-summon','召喚獸 SYUKIRU','欺騙神殿','SURASUTO防護罩'],
 ['last-devil','LAST DEVIL','黑之神殿上方 1 層','TENPESUTO盾'],['terror-devil','TERROR DEVIL','黑之神殿地上 1 階','正宗的足甲'],
 ['breeze','BREEZE RIZU','冰之洞窟','天狗的高下馱'],['haind','HAINDO UORU','黑之神殿','忍者裝束'],
 ['ice-giant','冰靈巨人','冰之寨 5 層','米斯里魯鎧甲'],['ha-death','HADEATH 龍','NISU 島','女神的項鍊'],
 ['hidden-b3','冰宮隱形敵人','隆特尼亞地下迷宮 B3','@ice-gem'],['maze-spider','迷宮蜘蛛','隆特尼亞地下迷宮 B3','@air-gem|毛皮']
 ];
 const attach=(m,r,source)=>{
  (m.loot??=[]).push(r.id);(r.droppedBy??=[]).push(m.id);
  m.sources=[...new Set([...m.sources,source])];m.related=[...new Set([...(m.related||[]),r.id])];
  r.related=[...new Set([...(r.related||[]),m.id])];
  if(r.armor)r.summary='可由'+m.title+'掉落。掉落率未確認。';
 };
 const byId=new Map(db.records.map(r=>[r.id,r]));
 for(const [key,title,place,items] of groups){
  const m={id:'drop-'+key,title,kind:'monster',region:'general',tag:'怪物掉寶',area:place,depth:'curated',status:'archive',related:[],sources:[],facts:[['地點',place]]};
  for(const name of items.split('|')){
   const rs=name[0]==='@'?[byId.get(name.slice(1))]:db.records.filter(r=>r.kind==='item'&&r.equipment?.title===name);
   if(rs.length!==1||!rs[0])throw Error('Unmatched loot: '+name);const r=rs[0];attach(m,r,r.stone?'stone-wind':r.equipment.source);
  }
  db.records.push(m);m.summary=place+'。可取得：'+m.loot.map(id=>byId.get(id).title).join('、')+'。掉落率未確認。';
 }
 const robe=db.records.find(r=>r.armor&&r.title==='魔法袍'&&r.equipment.tier==='白色');
 if(robe)attach(byId.get('boss-mendei'),robe,byId.get('boss-mendei').sources[0]);
 for(const [mid,id,src] of [['gold-fish','scale','novice'],['little-ghost','short-sword','sword']])attach(byId.get(mid),byId.get(id),src);
 // Portrait crops from captioned originals; the source image remains available for comparison.
 const archive='https://omega.idv.tw/gif/LIFESTORM2/';
 db.sources['monster-dock']={name:'遊戲碼頭｜羽化轉職・黃金魚人位置圖',url:archive+'ls2-mickis/lsdata/lsturning1.html'};
 db.sources['monster-star']={name:'星魂族｜相片第三頁・實戰截圖',url:archive+'ls2star/photo3.html'};
 const plates=[
  ['gold-fish',64,67,'monster-dock','ls2-mickis/lsdata/gif/1up.jpg','舊攻略插圖'],
  ['drop-time-demon',157,147,'monster-star','ls2star/star/p20.jpg','實戰截圖'],
  ['drop-shining-slime',77,118,'monster-star','ls2star/star/p10.jpg','實戰截圖']
 ];
 for(const [id,width,height,source,file,caption] of plates){
  const r=db.records.find(r=>r.id===id);r.sources=[...new Set([...r.sources,source])];
  media.entries[id]={src:'assets/original/monsters/'+id+'.png',width,height,page:db.sources[source].url,url:archive+file,caption};
 }
})();
