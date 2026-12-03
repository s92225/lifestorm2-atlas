'use strict';
(() => {
 // This overlay belongs to the new atlas. The legacy handbook and catalogue are unchanged.
 const {LS2: db, LS2Media: media} = window;
 const archive = 'https://omega.idv.tw/gif/LIFESTORM2/';
 const forum = 'https://omega.idv.tw/kdb120/viewthread.php?threadid=4364&page=1&viewm=#post13011';
 const sources = {
  'stone-wing': {name:'精靈聯盟｜魔法寶石原表與原圖',note:'13 個具名稱的條目、對應 GIF 與舊表列值',url:archive+'ls2_wingchord/eq/eq14.html'},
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
 const drop = (monster,text,...refs) => ({...method('怪物掉落',text,...refs),record:'drop-'+monster,action:'查看怪物'});
 const bounty = (text,...refs) => ({...method('通緝獎賞',text,...refs),record:'magic-stone-bounties',action:'查看領賞地點'});
 const create = (skill) => method('創角取得','建立角色時，初始技能選擇「'+skill+'」。','stone-wind','gems');
 const witch = '魔女之屋（又稱魔女之館），向艾兒菲爾克購買。';
 const market = '艾卡神殿魔法店、魔女之屋';
 const grants = {
  blaze: buy('拉蘭城魔法店 1、賽斯城魔法店、索尼爾城魔法店、'+market+'有售。'),
  life: buy('索尼爾城魔法店、席爾威村魔法店、'+market+'有售。'),
  air: buy('拉蘭城魔法店 2、賽斯城魔法店、索尼爾城魔法店、席爾威村魔法店、'+market+'有售。'),
  ice: buy('索尼爾城魔法店、席爾威村魔法店、'+market+'有售。')
 };
 const price = (label,value,detail,...refs) => ({label,value,detail,refs});
 const retail = (amount) => price('店舖售價',amount,'舊店舖表階級欄列「見習生」。','stone-shops','stone-wing','stone-forum');
 const sale = (amount) => price('賣出價',amount,'遊戲頻道轉載表所列；並非購入價格。','stone-forum');
 const listed = (amount) => price('裝備表列值',amount,'原表「值段」欄；未確認有商店出售。','stone-wing');

 const witchPlace = 'wind-grenia-598-451', soniel = 'wind-grenia-777-553', silvey = 'wind-grenia-270-389';
 const bountyId='magic-stone-bounties';
 const stoneMaps={
  air:[{route:'b3',label:'查看地下迷宮 B3 地圖'}],
  ice:[{route:'b3',label:'查看地下迷宮 B3 地圖'}],
  elect:[{place:'wind-grenia-93-961',label:'查看阿魯達那王之墓入口地面圖'}],
  inteli:[{place:'wind-grenia-1377-361',label:'查看古代遺跡入口地面圖'}]
 };
 for(const code of Object.keys(grants).concat(['evil','elect','light','death'])){
  (stoneMaps[code]??=[]).push({place:witchPlace,label:'查看魔女之屋地面圖'});
 }
 // Original sprite row order and filename.
 const stones = [
  ['blaze','火炎',['火焰魔石','火焰珠','火珠','火之魔石','BLAAZE'],[create('魔法師'),grants.blaze],[retail(10000),sale(2000)],['creation','laran','sais',soniel,witchPlace]],
  ['life','生命',['生命魔石','生命珠','生命之石','生命之魔石'],[create('僧侶'),grants.life],[retail(30000),sale(6000)],['creation',soniel,silvey,witchPlace]],
  ['air','疾風',['風魔石','風之魔石','風珠','大氣'],[
   drop('maze-spider','在隆特尼亞地下迷宮 B3 擊敗迷宮蜘蛛（DANGER 蜘蛛）。確切掉落座標未確認。','gems','stone-wind','stone-forum','stone-tunnel'),grants.air,
   bounty('完成「アヴァタ・ミラ」的通緝任務後，可選擇此魔石作為報酬。','stone-bounties')
  ],[retail(10000),sale(2000)],['map-b3','ike','laran','sais',soniel,silvey,witchPlace,bountyId],[[67,85],[53,83]]],
  ['ice','冰雪',['冰魔石','冰之魔石','冰珠','吹雪'],[
   drop('hidden-b3','在隆特尼亞地下迷宮 B3 的冰宮擊敗隱形敵人。可用「千里眼」協助尋找。','gems','stone-wind','stone-tokyo','stone-tunnel'),grants.ice,
   bounty('完成「アヴァタ・ミラ」的通緝任務後，可選擇此魔石作為報酬。','stone-bounties')
  ],[retail(20000),sale(4000)],['map-b3','clairvoyance',soniel,silvey,witchPlace,bountyId],[[275,265]]],
  ['evil','惡魔',['邪惡魔石','惡魔魔石','惡魔珠'],[
   buy(witch),bounty('交付奈依特枚亞、米爾其或「不死者」ジヴィー的魂，可選擇 EVIL 作為報酬。','gems','stone-forum','stone-bounties'),
   method('掉落未確認','有鐵的巨人兵掉落的線索；另有攻略指向阿魯達那王之墓，但未說明取得方式。','stone-forum','stone-wind')
  ],[retail(30000),sale(6000)],[witchPlace,bountyId]],
  ['elect','閃電',['雷魔石','閃電魔石','雷之寶石','雷珠'],[
   buy(witch),drop('zombie-king','在賽斯城附近的阿魯達那王之墓（ARUKATA）擊敗殭屍王。','stone-wind'),
   bounty('完成「アヴァタ・ミラ」的通緝任務後，可選擇此魔石作為報酬。','stone-bounties')
  ],[retail(40000),sale(8000)],[witchPlace,'sais',bountyId]],
  ['light','閃光',['光魔石','光之魔石','閃光魔石','閃光珠'],[
   buy(witch),drop('shining-slime','在 NARU 之村附近的密林遺跡 5F 擊敗發光的史萊姆類敵人。確切敵名及入口座標未確認。','stone-wind','stone-tokyo','stone-forum')
  ],[retail(50000),sale(10000)],[witchPlace]],
  ['death','死亡',['死亡魔石','死亡珠','死之魔石'],[
   buy(witch),method('購買條件','有商人以較低價格購入的記錄；一般角色能否購買及所需星數未確認。','stone-tokyo','stone-wind','stone-shops')
  ],[
   price('店舖售價',200000,'遊戲碼頭店舖表、精靈聯盟裝備表及論壇轉載均列此價。','stone-shops','stone-wing','stone-forum'),
   price('玩家記錄',120000,'卡哇伊樂園記為「商人 8 星」，風之樂園則記為「高於等級八」。兩者同價，門檻未確認。','stone-tokyo','stone-wind'),
   sale(40000)
  ],[witchPlace]],
  ['inteli','知性',['知識','知性魔石','知識魔石','知識珠','INTELLI'],[
   drop('ruin-satan','在大陸北方沙漠的古代遺跡最底層（B10）擊敗撒旦。紅色及綠色撒旦的掉落率未確認。','stone-wing','stone-wind','stone-tokyo','stone-forum'),
   bounty('交付拉比特法特、卡拉米迪‧米爾其或極威的魂，可選擇此魔石作為報酬。','gems','stone-forum','stone-bounties')
  ],[listed(30000),sale(6000)],['wind-grenia-1377-361',bountyId]],
  ['metal','物質',['物質魔石','物質珠','金屬魔石','祈禱葛雷姆'],[
   drop('prayer-golem','在艾卡神殿浮遊之間擊敗移動較快的祈禱巨人（祈禱葛雷姆／GOLEM）。','stone-wing','stone-wind','stone-tokyo'),
   bounty('交付雷冥帝霸‧炎功或裘邦‧黑爾蓋斯的魂，可選擇此魔石作為報酬。','gems','stone-forum','stone-bounties')
  ],[listed(30000),sale(6000)],[bountyId]],
  ['holy','神聖',['天使','神聖魔石','神聖珠','聖之魔石','HIDOUN'],[
   drop('ice-hidoun','在大陸冰原的冰之碉堡 B4（東 68、南 70）擊敗冰靈多恩。','stone-wing','stone-wind','gems','stone-forum'),
   bounty('交付裘邦‧黑爾蓋斯的魂，可選擇 HOLY 作為報酬。','stone-tokyo','stone-bounties'),
   method('其他線索','冰之洞窟的海蛇可能掉落；品種及樓層未確認。','stone-forum')
  ],[listed(30000),sale(6000)],[bountyId],[[68,70]]],
  ['space','空間',['空間魔石','空間珠','空間之魔石','RUFUASU'],[
   drop('white-tower-rufuasu','在白之塔 15F 擊敗光之支配者魯法斯（RUFUASU）。','stone-wing','stone-wind','gems','stone-forum')
  ],[listed(100000),sale(20000)],[]],
  ['force','召喚卡',['力量魔石','四石版','四石板','石版','石板'],[
   {...method('四石版任務','在隆特尼亞收集光、闇、龍、鷲四塊石版。石版座標與集齊後的領取步驟未確認。','stone-wing','items','stone-mixi'),record:'force-tablets',action:'查看四塊石版'}
  ],[price('裝備表列值',0,'任務道具；0 G 不代表可免費購買。','stone-wing')],['force-tablets']]
 ];
 const sourceNotes={
  air:'迷宮蜘蛛的位置：魔石表記為 (67, 85)，海底隧道攻略記為 (53, 83)。',
  ice:'遊戲碼頭標為冰宮右上方；海底隧道攻略記為 (275, 265)。',
  holy:'冰之碉堡在部分攻略中稱為冰之洞窟。遊戲碼頭及論壇轉載均列座標 (68, 70)。',
  force:'精靈聯盟記為集齊石版後向占卜師索取；天魂只確認石版與召喚卡有關。日版玩家則憶述召喚古神後可能留下 FORCE，尚未確認是相同步驟。'
 };
 const stoneRecords = stones.map(([code,aspect,aliases,methods,prices,related,coordinates]) => {
  const id=code+'-gem', title=code.toUpperCase()+' 魔石';
  const refs=[...new Set(['stone-wing',...methods.flatMap(o=>o.refs),...prices.flatMap(o=>o.refs)])];
  media.entries[id]={
   url:archive+'ls2_wingchord/images3/'+code+'.gif',
   page:sources['stone-wing'].url,source:'stone-wing',title,
   src:'assets/original/magic-stones/'+code+'.gif',width:35,height:34
  };
  return {id,title,kind:'item',tag:'魔石',region:'general',depth:'curated',status:'archive',aliases:[code,aspect,...aliases],
   summary:code==='force'?'特定召喚卡所需的任務魔石，無法在一般商店購買。':aspect+'系魔石，可用於合成魔法。',
   related:[...related,'magic-gems'],sources:refs,
   stone:{aspect,methods,prices,note:sourceNotes[code],coordinates:coordinates??[],maps:stoneMaps[code]??[]},
   facts:[...methods.map(m=>[m.label,m.text]),...prices.map(p=>[p.label,p.value.toLocaleString('en-US')+' G'])]
  };
 });
 const tabletId='force-tablets';
 const tablets={
  id:tabletId,title:'召喚卡的四塊石版',kind:'item',tag:'任務道具',region:'londinia',depth:'curated',status:'archive',
  aliases:['召喚卡','石板','光之石版','闇之石版','龍之石版','鷲之石版'],
  summary:'收集光、闇、龍、鷲四塊石版，供 FORCE 魔石及召喚卡任務使用。集齊後的交付步驟未確認。',
  facts:[['四塊石版位置','四塊石版散佈於隆特尼亞，各自的座標未確認。']],
  related:['force-gem'],sources:['items','stone-wing','stone-mixi']
 };
 const ids=stoneRecords.map(r=>r.id), idsSet=new Set(ids);
 const bounties={
  id:bountyId,title:'通緝犯魔石獎賞',kind:'system',region:'general',depth:'curated',status:'archive',
  aliases:['賞金逃犯','通緝獎賞','索尼爾告示牌','魔石兌換'],
  summary:'擊敗指定通緝犯後，帶其魂前往索尼爾或拉蘭領賞。魔石是可選的報酬，並非直接掉落，也不會全部發放。',
  facts:[
   ['舊表兌換地點','葛利尼亞：索尼爾 (823, 468) 或拉蘭 (737, 1255)；現場入口未核實。'],
   ['EVIL','奈依特梅亞、卡拉米迪‧米爾其及ジヴィー。'],
   ['INTELI','拉比特法特、卡拉米迪‧米爾其、極威（不死者）。'],
   ['METAL／HOLY','雷冥帝霸‧炎功列 METAL；裘邦‧黑爾蓋斯列 METAL、HOLY。'],
   ['AIR／ICE／ELECT','アヴァタ・ミラ，三種魔石均為可選報酬。'],
  ],
  related:['air-gem','ice-gem','elect-gem','evil-gem','inteli-gem','metal-gem','holy-gem','laran',soniel],
  sources:['stone-bounties','stone-forum','stone-tokyo']
 };
 const shopIDs=['blaze','life','air','ice','evil','elect','light','death'].map(code=>code+'-gem');
 const patches = new Map([
  ['magic-gems',{summary:'舊版以魔石配搭魔法；FORCE 則用於特定召喚卡。圖鑑獨立收錄 13 粒魔石。',related:[...ids,'creation'],facts:[['魔石數量','13 粒']],sources:['gems','stone-wing','stone-wind','stone-forum','kimo']}],
  [witchPlace,{aliases:['魔女之館','魔女之屋','艾兒菲爾克'],summary:'艾兒菲爾克在此出售八種魔石。購買 DEATH 的商人價格與一般售價不同，技能門檻未確認。',facts:[['舊店舖表','BLAZE、LIFE、AIR、ICE、EVIL、ELECT、LIGHT、DEATH。']],related:shopIDs,sources:['wind','stone-shops','stone-wind','stone-tokyo']}]
 ]);
 db.records=[...db.records.filter(r=>!idsSet.has(r.id)).map(r=>patches.has(r.id)?{...r,...patches.get(r.id)}:r),...stoneRecords,tablets,bounties];
 db.updated='2026-11-16';
 media.uniqueImages=new Set(Object.values(media.entries).map(art=>art.src)).size;
 db.coverage=[...db.coverage,{id:'stone-wing',rows:13,ids,fields:'魔石名稱、對應原圖、取得方法；舊店售、賣出及玩家價分開。',gap:'缺乏遊戲實測；部分掉落、任務位置及商人門檻未確認。'}];
 for(const r of [...stoneRecords,tablets,bounties])db.relations[r.id]=r.related;
 for(const [id,patch] of patches)db.relations[id]=patch.related;
})();
