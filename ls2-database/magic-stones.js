'use strict';
(() => {
 // This overlay belongs to the new atlas. The legacy handbook and catalogue are unchanged.
 const {LS2: db, LS2Media: media} = window;
 const archive = 'https://omega.idv.tw/gif/LIFESTORM2/';
 const forum = 'https://omega.idv.tw/kdb120/viewthread.php?threadid=4364&page=1&viewm=#post13011';
 const sources = {
  'stone-wing': {name:'精靈聯盟｜魔法寶石原表與原圖',note:'13 個有名條目、對應 GIF 與舊表列值',url:archive+'ls2_wingchord/eq/eq14.html'},
  'stone-shops': {name:'遊戲碼頭｜大陸店舖價目',note:'店名、店號、售價、階級欄',url:archive+'ls2-mickis/lsdata/lsbyu2.html'},
  'stone-wind': {name:'風之樂園｜魔法石取得',note:'角色技能、掉落地點及玩家條件',url:archive+'lifestorm2.tw.to/005/005a.html'},
  'stone-tokyo': {name:'卡哇伊樂園｜玩家魔法紀錄',note:'商人價、掉落與言靈經驗，並非店舖價目',url:archive+'ls2-newtokyo/010.html'},
  'stone-forum': {name:'奧米加論壇｜遊戲頻道魔石表轉載',note:'原表的買、賣與入手法欄位',url:forum},
  'stone-tunnel': {name:'奧米加論壇｜海底隧道走法轉載',short:'海底隧道舊帖',note:'另列初島 B3 掉落座標',url:forum.replace('13011','13014')},
  'stone-bounties': {name:'奧米加論壇｜賞金逃犯表轉載',short:'舊通緝表',note:'交付魂的地點、各逃犯的魔石獎賞選項',url:forum.replace('13011','13015')},
  'stone-mixi': {name:'mixi｜日版玩家回憶（第 26 則）',note:'四石版、召喚卡與 FORCE 的不確定記錄',url:'https://mixi.jp/view_bbs.pl?comm_id=457110&id=4779094'}
 };
 Object.assign(db.sources,sources);

 const method = (label, text, ...refs) => ({label,text,refs});
 const buy = (text) => method('店舖購買',text,'stone-shops');
 const drop = (text,...refs) => method('怪物掉落',text,...refs);
 const bounty = (text,...refs) => method('通緝獎賞',text,...refs);
 const create = (skill) => method('創角取得','建立角色時，初始技能揀「'+skill+'」。','stone-wind','gems');
 const witch = '魔女之屋（又稱魔女之館），找艾兒菲爾克。';
 const market = '艾卡神殿魔法店、魔女之屋';
 const grants = {
  blaze: buy('拉蘭城魔法店 1、賽斯城魔法店、索尼爾城魔法店、'+market+'有售。'),
  life: buy('索尼爾城魔法店、席爾威村魔法店、'+market+'有售。'),
  air: buy('拉蘭城魔法店 2、賽斯城魔法店、索尼爾城魔法店、席爾威村魔法店、'+market+'有售。'),
  ice: buy('索尼爾城魔法店、席爾威村魔法店、'+market+'有售。')
 };
 const price = (label,value,detail,...refs) => ({label,value,detail,refs});
 const retail = (amount) => price('店舖售價',amount,'舊店舖表階級欄列「見習生」。','stone-shops','stone-wing','stone-forum');
 const sale = (amount) => price('賣出價',amount,'遊戲頻道轉載表所列；唔係入手價。','stone-forum');
 const listed = (amount) => price('裝備表列值',amount,'原表「值段」欄；未有店舖出售記錄。','stone-wing');

 const witchPlace = 'wind-grenia-598-451', soniel = 'wind-grenia-777-553', silvey = 'wind-grenia-270-389';
 const bountyId='magic-stone-bounties';
 const stoneMaps={
  air:{route:'b3',label:'查看地下迷宮 B3 地圖'},
  ice:{route:'b3',label:'查看地下迷宮 B3 地圖'},
  inteli:{place:'wind-grenia-1377-361',label:'查看古代遺跡入口地面圖'}
 };
 for(const code of ['evil','elect','light','death'])stoneMaps[code]={place:witchPlace,label:'查看魔女之屋地面圖'};
 // Original sprite row order and filename.
 const stones = [
  ['blaze','火炎',['火焰魔石','火焰珠','火珠','火之魔石','BLAAZE'],[create('魔法師'),grants.blaze],[retail(10000),sale(2000)],['creation','laran','sais',soniel,witchPlace]],
  ['life','生命',['生命魔石','生命珠','生命之石','生命之魔石'],[create('僧侶'),grants.life],[retail(30000),sale(6000)],['creation',soniel,silvey,witchPlace]],
  ['air','疾風',['風魔石','風之魔石','風珠','大氣'],[
   drop('隆特尼亞地下迷宮 B3，打迷宮蜘蛛（DANGER 蜘蛛）。魔石表記 (67, 85)，海底隧道舊帖另記 (53, 83)；兩組座標分開保留。','gems','stone-wind','stone-forum','stone-tunnel'),grants.air,
   bounty('舊通緝表另將 AIR 列為「アヴァタ・ミラ」嘅報酬選項。','stone-bounties')
  ],[retail(10000),sale(2000)],['map-b3','ike','laran','sais',soniel,silvey,witchPlace,bountyId],[[67,85],[53,83]]],
  ['ice','冰雪',['冰魔石','冰之魔石','冰珠','吹雪'],[
   drop('隆特尼亞地下迷宮 B3，去冰宮打隱形敵人。遊戲碼頭寫右上方；海底隧道舊帖另記冰宮 (275, 265)。有玩家建議帶千里眼。','gems','stone-wind','stone-tokyo','stone-tunnel'),grants.ice,
   bounty('舊通緝表另將 ICE 列為「アヴァタ・ミラ」嘅報酬選項。','stone-bounties')
  ],[retail(20000),sale(4000)],['map-b3','clairvoyance',soniel,silvey,witchPlace,bountyId],[[275,265]]],
  ['evil','惡魔',['邪惡魔石','惡魔魔石','惡魔珠'],[
   buy(witch),bounty('奈依特枚亞（另寫奈依特梅亞）嘅通緝獎賞之一。舊通緝表亦喺米爾其同「不死者」ジヴィー嘅魔石欄列出 EVIL。','gems','stone-forum','stone-bounties'),
   method('掉落線索','論壇轉載另外提到鐵的巨人兵，未確認出沒地點。','stone-forum')
  ],[retail(30000),sale(6000)],[witchPlace,bountyId]],
  ['elect','閃電',['雷魔石','閃電魔石','雷之寶石','雷珠'],[
   buy(witch),drop('到賽斯城附近嘅阿魯達那王之墓（ARUKATA），打殭屍王。呢條係風之樂園嘅掉落記錄。','stone-wind'),
   bounty('舊通緝表另將 ELECT 列為「アヴァタ・ミラ」嘅報酬選項。','stone-bounties')
  ],[retail(40000),sale(8000)],[witchPlace,'sais',bountyId]],
  ['light','閃光',['光魔石','光之魔石','閃光魔石','閃光珠'],[
   buy(witch),drop('到 NARU 之村附近嘅密林遺跡 5F，打發光嘅史萊姆類敵人；相片、確切敵名同入口座標未對定。','stone-wind','stone-tokyo','stone-forum')
  ],[retail(50000),sale(10000)],[witchPlace]],
  ['death','死亡',['死亡魔石','死亡珠','死之魔石'],[
   buy(witch),method('商人條件有異','兩份玩家攻略都提到商人技能，但門檻寫法唔同；舊店表冇列商人星數，唔代表冇限制。','stone-tokyo','stone-wind','stone-shops')
  ],[
   price('店舖售價',200000,'遊戲碼頭店舖表、精靈聯盟裝備表同論壇轉載均列此價。','stone-shops','stone-wing','stone-forum'),
   price('玩家記錄',120000,'卡哇伊樂園寫「商人 8 星」；風之樂園同價，但寫「高於等級八」。唔合併成單一規則。','stone-tokyo','stone-wind'),
   sale(40000)
  ],[witchPlace]],
  ['inteli','知性',['知識','知性魔石','知識魔石','知識珠','INTELLI'],[
   drop('去大陸北方沙漠嘅古代遺跡最底層（精靈聯盟列 B10），打撒旦。玩家記錄提到紅、綠兩種，未有可核實掉率。','stone-wing','stone-wind','stone-tokyo','stone-forum'),
   bounty('遊戲碼頭及論壇轉載列拉比特法特、卡拉米迪‧米爾其或極威。','gems','stone-forum','stone-bounties')
  ],[listed(30000),sale(6000)],['wind-grenia-1377-361',bountyId]],
  ['metal','物質',['物質魔石','物質珠','金屬魔石','祈禱葛雷姆'],[
   drop('去艾卡神殿浮遊之間，打移動較快嗰隻祈禱巨人（祈禱葛雷姆／GOLEM）。','stone-wing','stone-wind','stone-tokyo'),
   bounty('遊戲碼頭及論壇轉載列雷冥帝霸‧炎功或裘邦‧黑爾蓋斯。','gems','stone-forum','stone-bounties')
  ],[listed(30000),sale(6000)],[bountyId]],
  ['holy','神聖',['天使','神聖魔石','神聖珠','聖之魔石','HIDOUN'],[
   drop('去大陸冰原嘅冰之碉堡 B4（部分攻略寫冰之洞窟），打冰靈多恩。遊戲碼頭及論壇轉載列 (68, 70)。','stone-wing','stone-wind','gems','stone-forum'),
   bounty('卡哇伊樂園記錄可用裘邦‧黑爾蓋斯嘅通緝獎賞換；舊通緝表亦列 HOLY。','stone-tokyo','stone-bounties'),
   method('其他線索','論壇魔石轉載表另提過冰之洞窟一種海蛇；未確認品種同樓層。','stone-forum')
  ],[listed(30000),sale(6000)],[bountyId],[[68,70]]],
  ['space','空間',['空間魔石','空間珠','空間之魔石','RUFUASU'],[
   drop('去白之塔 15F，打光之支配者魯法斯（RUFUASU）。','stone-wing','stone-wind','gems','stone-forum')
  ],[listed(100000),sale(20000)],[]],
  ['force','召喚卡',['力量魔石','四石版','四石板','石版','石板'],[
   method('四石版任務','集齊光、闇、龍、鷲四塊石版。精靈聯盟寫集齊後向占卜師索取；天魂確認四塊石版同 FORCE／召喚卡有關。','stone-wing','items'),
   method('日版玩家回憶','另有記錄指召喚古神後先可能留下 FORCE。占卜師位置、觸發方式同成功率未確認。','stone-mixi')
  ],[price('裝備表列值',0,'任務道具；0 G 唔代表可以免費買。','stone-wing')],['force-tablets']]
 ];
 const stoneRecords = stones.map(([code,aspect,aliases,methods,prices,related,coordinates]) => {
  const id=code+'-gem', title=code.toUpperCase()+' 魔石';
  const refs=[...new Set(['stone-wing',...methods.flatMap(o=>o.refs),...prices.flatMap(o=>o.refs)])];
  media.entries[id]={
   url:archive+'ls2_wingchord/images3/'+code+'.gif',
   page:sources['stone-wing'].url,source:'stone-wing',title,
   src:'assets/original/magic-stones/'+code+'.gif',width:35,height:34
  };
  return {id,title,kind:'item',tag:'魔石',region:'general',depth:'curated',status:'archive',aliases:[code,aspect,...aliases],
   summary:code==='force'?'特定召喚卡會用到嘅任務魔石，唔係一般店售魔石。':aspect+'系魔石，用於舊版魔法配搭。',
   related:[...related,'magic-gems'],sources:refs,
   stone:{aspect,methods,prices,coordinates:coordinates??[],map:stoneMaps[code]},
   facts:[...methods.map(m=>[m.label,m.text]),...prices.map(p=>[p.label,p.value.toLocaleString('en-US')+' G｜'+p.detail])]
  };
 });
 const tabletId='force-tablets';
 const tablets={
  id:tabletId,title:'召喚卡的四塊石版',kind:'item',tag:'任務道具',region:'londinia',depth:'curated',status:'archive',
  aliases:['召喚卡','石板','光之石版','闇之石版','龍之石版','鷲之石版'],
  summary:'收集光、闇、龍、鷲四塊石版，再按舊攻略所述流程取得 FORCE；天魂亦將呢組道具同購買召喚卡連結。',
  facts:[['四塊石版位置','天魂將光、闇、龍、鷲石版都列為散佈於隆特尼亞，未確認各自座標。']],
  related:['force-gem'],sources:['items','stone-wing','stone-mixi']
 };
 const ids=stoneRecords.map(r=>r.id), idsSet=new Set(ids);
 const bounties={
  id:bountyId,title:'通緝犯魔石獎賞',kind:'system',region:'general',depth:'curated',status:'archive',
  aliases:['賞金逃犯','通緝獎賞','索尼爾告示牌','魔石兌換'],
  summary:'舊通緝表寫擊倒指定通緝犯後，帶佢嘅魂到索尼爾或拉蘭兌換。表內列嘅係獎賞選項，並非擊倒後直接掉落或全部送出。',
  facts:[
   ['舊表兌換地點','葛利尼亞：索尼爾 (823, 468) 或拉蘭 (737, 1255)；現場入口未核實。'],
   ['EVIL','奈依特梅亞；舊通緝表另列卡拉米迪‧米爾其及ジヴィー。'],
   ['INTELI','拉比特法特、卡拉米迪‧米爾其、極威（不死者）。'],
   ['METAL／HOLY','雷冥帝霸‧炎功列 METAL；裘邦‧黑爾蓋斯列 METAL、HOLY。'],
   ['AIR／ICE／ELECT','アヴァタ・ミラ，舊表列三款魔石作報酬選項。'],
  ],
  related:['air-gem','ice-gem','elect-gem','evil-gem','inteli-gem','metal-gem','holy-gem','laran',soniel],
  sources:['stone-bounties','stone-forum','stone-tokyo']
 };
 const shopIDs=['blaze','life','air','ice','evil','elect','light','death'].map(code=>code+'-gem');
 const patches = new Map([
  ['magic-gems',{summary:'舊版以魔石配搭魔法；FORCE 則用於特定召喚卡。圖鑑獨立收錄 13 粒魔石。',related:[...ids,'creation'],facts:[['魔石數量','13 粒']],sources:['gems','stone-wing','stone-wind','stone-forum','kimo']}],
  [witchPlace,{aliases:['魔女之館','魔女之屋','艾兒菲爾克'],summary:'魔女艾兒菲爾克嘅店。遊戲碼頭舊店表列有八種魔石；DEATH 另有商人舊價記錄。',facts:[['舊店舖表','BLAZE、LIFE、AIR、ICE、EVIL、ELECT、LIGHT、DEATH。']],related:shopIDs,sources:['wind','stone-shops','stone-wind','stone-tokyo']}]
 ]);
 db.records=[...db.records.filter(r=>!idsSet.has(r.id)).map(r=>patches.has(r.id)?{...r,...patches.get(r.id)}:r),...stoneRecords,tablets,bounties];
 db.updated='2026-11-16';
 media.uniqueImages=new Set(Object.values(media.entries).map(art=>art.src)).size;
 db.coverage=[...db.coverage,{id:'stone-wing',rows:13,ids,fields:'魔石名稱、對應原圖、取得方法；舊店售、賣出及玩家價分開。',gap:'缺乏遊戲實測；部分掉落、任務位置及商人門檻未確認。'}];
 for(const r of [...stoneRecords,tablets,bounties])db.relations[r.id]=r.related;
 for(const [id,patch] of patches)db.relations[id]=patch.related;
})();
