'use strict';
(() => {
 const db=window.LS2, base='https://omega.idv.tw/gif/LIFESTORM2/';
 const pages={
  'dock-guild':['遊戲碼頭｜葛莉尼亞任務大全','小秉記錄的公會委託、交付及報酬','ls2-mickis/lsdata/lsmission2.html'],
  'guild-kimo':['幻殺傭兵團｜任務解迷','玩家攻略，包括任務日夜、入口讀數及部分掉落','ls22kimo/no10.htm'],
  'guild-hk':['沙威馬香港｜任務攻略','包含日文名音譯；與風之樂園部分段落接近','ls2hk/event/event.html'],
  'wind-grave':['風之樂園｜墓地調查','墓地入口、夜間條件及地下二樓密門','lifestorm2.tw.to/003/003b-2.html'],
  'wind-dragon':['風之樂園｜龍退治','龍森林位置及日夜岔路記錄','lifestorm2.tw.to/003/003b-3.html'],
  'wind-kelly':['風之樂園｜拯救凱黎','村口、地下傳送及報酬','lifestorm2.tw.to/003/003b-4.html'],
  'dock-ranks':['遊戲碼頭｜羽化轉職','砂時鐘、十九人及黑白島兩條進階路線','ls2-mickis/lsdata/lsturning1.html'],
  'kimo-ranks':['幻殺傭兵團｜轉職晉階','技能師日夜表及黑之島舊攻略','ls22kimo/no9.htm'],
  'kimo-brave':['幻殺傭兵團｜勇者任務','勇者階級前置、轉移徽章及追跡篇條件','ls22kimo/no11.htm'],
  'wind-ranks':['風之樂園｜十九人技','遊戲時間、技能選擇及各地技能師','lifestorm2.tw.to/003/003c-2.html'],
  'soul-brave':['天魂｜勇者攻略','追跡、救出及討伐開首；尾段未寫完','ls2_soul/brave_man.htm'],
  'wing-brave':['精靈聯盟｜勇者任務','死神三篇、物品交接及稱號','ls2_wingchord/task.html'],
  'wind-bounty':['風之樂園｜賞金獵人事件','兌換處及各目標可選的賞金','lifestorm2.tw.to/003/003b-18.html']
 };
 for(const [id,[name,note,path]] of Object.entries(pages))db.sources[id]={name,note,url:base+path};
 const index=new Map(db.records.map(r=>[r.id,r]));
 const add=(id,title,tag,summary,steps,sources,extra={})=>{
  const r={id,title,kind:'quest',region:'grenia',tag,summary,steps,sources,related:[],depth:'curated',status:'archive',...extra};
  db.records.push(r);index.set(id,r);return r;
 };
 const guild='公會委託',rank='升階',reaper='死神主線',errand='初始島差事';
 const dock='dock-guild',kimo='guild-kimo',hk='guild-hk',wing='wing-brave',soul='soul-brave';
 const guildStart='去拉蘭酒館的冒險者公會接委託。',guildReturn='返回公會尋找威特領賞。';
 const fee=amount=>[['舊版酬金',amount+' G']];
 for(const id of ['quest-dojo','quest-cross'])index.get(id).tag='初始島入門';
 for(const id of ['quest-shop','quest-mine','quest-letter'])index.get(id).tag='迪克一家';
 index.get('quest-adventurer').tag=rank;
 Object.assign(index.get('quest-kelly'),{tag:guild,status:'disputed',aliases:['解救凱利','拯救凱黎','救出KAIRI','GURANURA'],
  summary:'由拉蘭接委託，到凱利村地下擊敗海龍，再返回公會。酬金未確認，舊版金額分別為 2,000 G 和 3,000 G。',
  steps:[guildStart,'進入凱利村，經村內傳送點進入地下層。','打倒海龍葛啦努啦，再返回拉蘭交差。'],
  related:['laran','kelly','boss-kelly'],sources:['wind','title',dock,hk,'wind-kelly',kimo],
  accounts:[[dock,'村口 (320,1390)；酬金 2,000 G。'],['wind-kelly','村口 (320,1391)；酬金 3,000 G。'],[kimo,'酬金 2,000 G；村內進入地下層的位置記作 (47,46)。村外另記 (319,1188)，與另外兩份的座標不符。']]});
 add('quest-grave','墓地調查',guild,'夜間入拉蘭西面墓地，調查 B2 密門，擊敗狂術者滅恩。',[guildStart,'夜間進入墓地，前往地下二樓，面向牆壁調查密門。','進入房間與滅恩交談，獲勝後返回公會。'],[dock,kimo,'wind-grave','title'],{
  aliases:['狂術者滅恩','MENDEI'],facts:fee('3,000'),related:['laran','boss-mendei'],status:'disputed',
  accounts:[['wind-grave','地面 (424,1187)；B2 門 (14,1)。'],[dock,'地面 (425,1189)；B2 調查位置 (14,2)。'],[kimo,'地面 (424,1188)；B2 調查位置 (14,2)。']]});
 add('quest-dragon','擊退魔龍',guild,'去威斯塔村附近的龍森林；龍與寶箱會隨日夜換邊。',[guildStart,'由森林入口進入龍洞。龍與寶箱在不同岔路，日、夜各走哪一側尚未確定。','打倒魔龍後會傳送回地面。',guildReturn],[dock,kimo,'wind-dragon','title'],{
  aliases:['龍退治','魔龍擊退'],facts:fee('3,000'),related:['laran','vester'],status:'disputed',
  accounts:[[dock,'石中劍 (712,897)。洞內日間向右尋找龍，夜間向左。'],[kimo,'石中劍 (711,898)；左右方向與遊戲碼頭一致。'],['wind-dragon','龍森林記作 (713,985)，用上、下而非左、右描述岔路。未證實是同一視角或同一落點。']]});
 add('quest-goblin','擊退葛布林',guild,'入葛布林村尋找中央屋的首領，不設擊倒普通怪物的數量要求。',[guildStart,'去凱利村以西的葛布林山寨，沿村內通道到中央房間。','擊敗綠色首領，返回公會領賞。'],[dock,kimo,hk,'title'],{
  aliases:['小惡鬼退治','葛布林王','GOHUBU'],facts:[...fee('1,500'),['舊版首領掉落物','大馬士革鋼刃斧；並非公會發的賞金。']],related:['kelly','weapon-axe-18abb1b02d'],
  accounts:[[dock,'山寨記作 (195,1120)。'],[kimo,'山寨記作 (195,1122)。']]});
 add('quest-bandits','盜賊討伐',guild,'委託目標是拉蘭東面橋上的盜賊頭目。',[guildStart,'去拉蘭東面的橋，進入事件後尋找頭目交戰。',guildReturn],[dock,kimo,'title'],{
  aliases:['擊退盜賊','盜賊事件'],facts:fee('1,000'),related:['laran'],
  accounts:[[dock,'橋畔 (1002,1159)。'],[kimo,'橋畔 (1001,1158)。']]});
 add('quest-relic','秘寶探索',guild,'去密林遺跡取得石像；探索費及秘寶酬金是兩筆。',[guildStart,'深入遺跡，打倒大護柱，經後方通道到寶箱房。','打開金色寶箱取得石像，返回公會與威特、邦妮交談。'],[dock,kimo,hk,'title'],{
  aliases:['寶物探索','大護柱烏克奴伊','UGUNUI'],facts:[['探索費','2,000 G'],['秘寶酬金','5,000 G']],related:['wind-grenia-1321-835','laran'],status:'disputed',
  accounts:[[dock,'記錄侯村附近入口 (1321,835)。'],[kimo,'另一篇寫經 (1256,876) 去入口 (1452,801)。沒有證據指兩者是同一扇門。']]});
 add('quest-missing','找人',guild,'夜探宅第、取得牢房鑰匙，再護送 KOCHA 離開。',[guildStart,'前往 SAISU 的 FUANINYO 宅第 (329,877) 見屋主。夜間到屋內窗邊 (10,23) 聽對話。','去空屋 (301,892) 尋找 BAROKEN，事件完成後返回宅第擊敗 FUANINYO；調查後取得鑰匙。','開牢房救 KOCHA，經地下一樓的門 (29,5) 及房內密道 (18,7) 離開，途中保護他。'],[hk],{
  status:'partial',aliases:['尋人','KOCHA','FUANINYO'],facts:fee('3,000'),related:['sais','laran'],note:'其他版本的人名及任務條件尚未核實。'});
 add('quest-heirloom','家寶探索',guild,'憑信件及委託狀追查家寶，將斗篷交回原主。並非密林的石像任務。',[guildStart,'到 ZAIBA 家中 (705,1217) 取得識別證，調查酒桶取得信件。','去凱利以北尋找 FUEIN 取得據點鑰匙，再到地下道以東 (269,1009) 的盜賊據點，擊敗 DORAIGA 取得團長室鑰匙。','將信給 BAIN 換委託狀，交給 URU 換斗篷，最後將斗篷交還給 ZAIBA。'],[hk],{
  status:'partial',aliases:['ZAIBA','URU','斗篷委託'],facts:[['成功酬金','2,000 G'],['失敗酬金','500 G（失敗條件未確認）']],related:['kelly','laran'],note:'能否重新接取任務尚未確認。'});
 add('quest-delivery','初始島送貨',errand,'在村內配達櫃檯領一件貨，再送往指定村莊。',['到出發村尋找配達櫃檯；每次只能領取一件貨物，無須墊支。','確認目的地後，將貨送到指定村莊。'],['beginner'],{
  region:'londinia',aliases:['配達','打工送貨'],facts:[['玩家舊記','按村落距離，大約 40–80 G；並非固定報酬。']],related:['quest-villager']});
 add('quest-villager','護送村民',errand,'村內走動的 NPC 可能會請玩家帶路，不經配達櫃檯接單。',['與村內行走的 NPC 交談，記錄對方想去的村。','帶領他去指定村落完成護送。'],['beginner'],{
  region:'londinia',aliases:['帶路','護送 NPC'],facts:[['玩家舊記','約 40 G；未有逐村價目。']],related:['quest-delivery']});
 add('quest-explorer','升階：冒險者 → 探險家',rank,'領取砂時鐘後，須在遊戲內七日內拜訪十九位技能師。最後拜訪的導師決定新技能。',['先到拉蘭王宮內尋找二轉神官，領取砂時鐘。','在遊戲內七日之內拜訪十九位技能師，用砂時鐘查人數及剩餘時間。','將想學的第四個技能留到最後；例如弓術老師只在日間出現。'],['dock-ranks','kimo-ranks','wind-ranks'],{
  region:'between',aliases:['二轉','19人技','十九人技','計時沙','砂時鐘','沙時鐘','沙鐘','砂鐘','二轉建議路線'],facts:[['限期','遊戲內七日，並非現實七日。']],related:['quest-adventurer','sand-clock','quest-hero','ranks'],
  accounts:[['dock-ranks','武鬥家嚴爪：魯波依 (133,311)。'],['wind-ranks','同一技能師記作 (123,311)。'],['kimo-ranks','日間記作 (122,315)，夜間不在。完整十九人日夜表見這份來源。']]});
 add('quest-hero','升階：探險家 → 勇者',rank,'黑島或白島只需完成其中一線。擊敗該線的支配者後，與拉蘭國王交談，才算完成三轉。',[
  '夜間經法爾拉修洞窟前往黑之島，在黑之間擊敗闇之支配者。',
  '或在日間經葛樊山脈通道前往白之島，在白之間擊敗光之支配者。',
  '回拉蘭王宮與國王交談升階，再向魔女學習回村言靈。'
 ],['dock-ranks','kimo-ranks','wind','title'],{
  region:'between',aliases:['三轉','黑之島','白之島','黑之塔','白之塔','闇之支配者','光之支配者'],related:['quest-explorer','laran','space-gem','drop-white-tower-rufuasu','word-magic','ranks','quest-reaper-trail'],
  accounts:[
   ['dock-ranks','記為 70 級可轉，建議 80 級以上。黑之神殿入口為東 161、南 98，黑之塔入口為東 270、南 70。闇黑戒指記為 ATK +100、DEF +100。'],
   ['kimo-ranks','同樣建議 80 級以上。黑之神殿入口另記為東 161、南 101，黑之塔入口為東 270、南 71；法爾拉修洞窟的東座標另記 224。戒指則記為 ATK +100、DEF −100。'],
   ['wind','葛樊山脈通道兩端的南北口標法與《遊戲碼頭》相反；以兩端座標識別，不據名稱判斷方向。兩端地面位置不等於室內落點。']
  ]});
 add('quest-warp-escort','護送歐耳龍・瓦普','勇者支線','將賽雷特地下神殿的老人帶到 B10 魔法陣，取得轉移之紋章。',['到賽雷特一側地下道，經 B1 樓梯上去尋找歐耳龍・瓦普。','答應護送時逐層往下走，保持近距離，並留意他的生命值及中毒狀態。','護送到 B10 魔法陣，再取得轉移之紋章。紋章的用途另見道具條目。'],[wing,'archive-emblem','items'],{
  region:'between',map:'temple-b1',aliases:['轉移徽章任務','轉移紋章任務'],related:['transfer-emblem','quest-hero'],facts:[['適用階級','勇者。']],
  accounts:[[wing,'B1 尋找樓梯的位置記作 (26,93)。'],['archive-emblem','論壇導航點是 (26,92) 附近，不視為 NPC 精確站位。']]});
 add('quest-reaper-trail','死神任務：追跡篇',reaper,'取得龍、鷲兩證及隱藏道路鑰匙，夜間入拉蘭王宮揭穿假王。',['在賽雷特皇樹下挑戰鬥龍門，過五場試煉取龍之證；再經海底洞窟去鬥鷲門，取得鷲之證。','在拉蘭買卡修拉水，日間到大迷路交給王宮建築師，換隱藏道路鑰匙。','夜間由王宮後方地下道入夜之拉蘭，帶兩證過結界，到寢室與假王交戰。'],[wing,soul,'title'],{
  region:'between',aliases:['死神追蹤篇','夜之拉蘭','鬥鷲證'],facts:[['舊版獎勵','死神之袍']],related:['laran','quest-hero','quest-reaper-rescue'],
  accounts:[[wing,'完成稱號寫作「惡魔追跡者」。'],['title','稱號表寫作「惡魔追蹤者」。']]});
 add('quest-reaper-rescue','死神任務：救國篇',reaper,'用涅姆塔草打開欺騙神殿結界，在地牢接走真正的拉蘭王。',['追跡篇後，去拉蘭北面救國總部取得介紹狀，交給魔女。','去沙漠探索之門尋找占卜師取得魔法羽毛，再過冰原結界，向雪之占卜師取魔道書。將書交回魔女換涅姆塔草。','帶草去地下都市依克席翁 (55,20) 入欺騙神殿。擊敗沙蒙後取鑰匙，到地牢護送國王離開。'],[wing,soul,'items','title'],{
  region:'between',aliases:['死神救出篇','救出國王','欺騙神殿'],facts:[['完成稱號','討伐惡魔者']],related:['quest-reaper-trail','quest-reaper-finale','laran'],status:'disputed',
  accounts:[[wing,'護送獎勵記作「轉移之腕輪」。'],[soul,'救出篇結尾記作「轉移之指輪」。'],['items','天魂自己的道具表亦用「轉移之腕輪」。不同賽雷特護送任務的轉移之紋章。']]});
 add('quest-reaper-finale','死神任務：討伐篇',reaper,'救出國王後去尼斯島，開四道閘，擊敗幕後的魔導師。',['返回救國總部向國王取申請狀，帶往地下都市海賊據點換約束狀。','經奇米特村密道去港口上船，清除船底的死神後到尼斯島。','去古老小屋尋找地、水、火三把鑰匙。進入地下洞窟，擊敗白龍取得風之鑰；魔法陣去向受時間影響。','通過魔法陣後先打沙蒙，再打魔導師波爾多塞克。返回王宮向國王報告，後與凱爾索恩交談領賞。'],[wing,soul,'items','title'],{
  region:'between',aliases:['救國之英雄','尼斯島','波爾多塞克'],facts:[['完成稱號','救國之英雄'],['另記獎勵','祝福的戒指或復活的戒指；舊文未交代分配條件。']],related:['quest-reaper-rescue','laran'],
  note:'尼斯島後半段的步行路線尚未核實。'});
 add('bounty-exchange','通緝犯懸賞','賞金','在拉蘭以通緝犯的魂換賞金，金錢及其他獎品是選項，並非全部一併取得。',[],['wind-bounty','title','gems'],{
  kind:'system',aliases:['賞金獵人','賞金首','兌幣處'],related:['laran','metal-gem','evil-gem','inteli-gem'],
  facts:[['舊版兌換處','拉蘭 (737,1255)'],['50,000 G 選項','蘭迪；亦可選擇皇樹之葉。'],['100,000 G 選項','雷冥帝霸、拉比特法特、奈依特枚亞。'],['150,000 G 選項','卡拉米迪、裘邦、極威。'],['賞金獵人稱號','交魂 10 次及 50 次各可獲得一個稱號。']],
  note:'第八號目標「黃泉之子怨冥」的出沒地點及賞金未確認。'});
 add('boss-kelly','海龍葛啦努啦','任務首領','凱利村地下的任務首領；擊敗後回公會領賞，勿與龍森林的魔龍混淆。',[],[dock,kimo,hk],{
  kind:'monster',aliases:['GURANURA'],related:['quest-kelly','kelly'],facts:[['出沒','凱利村地下'],['掉落','掉落物未確認；公會酬金並非首領掉落。']]});
 add('boss-mendei','狂術者滅恩','任務首領','夜間墓地調查的對手，在地下二樓密門後面；能夠吸血。',[],[dock,kimo,'wind-grave'],{
  kind:'monster',aliases:['MENDEI'],related:['quest-grave'],facts:[['舊版掉落物','白階魔法袍，掉落率未確認。']]});
 const clock=index.get('sand-clock');
 clock.sources=[...new Set([...clock.sources,'dock-ranks','kimo-ranks'])];clock.status='archive';
 clock.summary='二轉由拉蘭王宮神官交給玩家，用於追蹤十九位技能師的拜訪進度。';
 clock.note='限期是遊戲內時間。各技能師可能只在特定時段出現。';clock.related.push('quest-explorer');
 const trail=index.get('quest-reaper-trail');trail.sources.push('kimo-brave');trail.facts.unshift(['前置階級','勇者。']);
 // One named roster rather than nineteen duplicate quest entries. These are one guide's readings.
 index.get('quest-explorer').mentors=[
  ['吐火使','貝迪・巴比','北哈布 (1264,316)','日人形、夜龍形'],
  ['魔法師','貝迪・多爾','初始島 (129,55)','日魂、夜現身'],
  ['僧侶','伊・摩恩・斯','王都大聖堂 (790,1278)','日／夜'],
  ['百寶箱','南希・涅羅','王都北 (530,1007)','只限日間'],
  ['閃避','伊拉・夫塔巴','賽斯 (344,895)','日／夜'],
  ['識別','愛莉・莎菈','索尼爾 (684,407)','日／夜'],
  ['千里眼','菲爾斯','王都西 (359,1307)','日／夜'],
  ['對炎系魔法增強','鈴鈴','王都拍賣房屋處 (658,1255)','日／夜'],
  ['對冰系魔法增強','斯諾恩・懷特','斯溫蒂洞窟三樓 (263,100)','日／夜'],
  ['對雷系魔法增強','麗雷','王都北方大迷路 (867,1110)','日／夜'],
  ['商人','凱達貝利','索尼爾城 (831,533)','日／夜'],
  ['治療師','拉克尤恩','滅哈布 (1276,328)','只限日間'],
  ['武鬥家','嚴爪','初始島 (122,315)','只限日間'],
  ['劍術家','索特・馬斯塔','地下都市 (149,115)','日／夜'],
  ['斧術家','A・吉貝克','密林附近 (1271,910)','日／夜'],
  ['槍術家','利爾賽・拉薩','海賊之村 (125,1036)','只限日間'],
  ['弓術家','歐雷・波鳥','王都附近 (1045,1284)','只限日間'],
  ['魔杖','德・庫歐','伊迪拉神殿 (1045,572)','日／夜'],
  ['巨大聲音','福特希摩','來往初始島的船上','日／夜']
 ];
 // Only explicit prerequisites belong here. Related entries alone do not imply a dependency.
 const requirements={
  'quest-cross':'完成冒險道場，取得太鼓判','quest-mine':'完成迪克的開店許可任務','quest-letter':'完成迪克的採礦任務',
  'quest-adventurer':'見習生；舊版記錄為 30 級以上，須交光輝魚鱗','quest-explorer':'已升為冒險者','quest-hero':'已升為探險家；有 70 級可三轉的舊記錄，現行門檻未確認',
  'quest-reaper-rescue':'完成死神任務：追跡篇','quest-reaper-finale':'完成死神任務：救國篇'
 };
 const outcomes={
  'quest-cross':'可前往拉蘭（交通路線）','quest-dojo':'冒險師匠太鼓判；開放地下迷宮','quest-kelly':'2,000 或 3,000 G（舊表有差異）',
  'quest-adventurer':'升為冒險者','quest-explorer':'升為探險家；新增第四項技能','quest-hero':'升為勇者；光或闇之繼承者。舊版記為 1,000,000 G',
  'quest-warp-escort':'轉移之紋章','quest-reaper-rescue':'討伐惡魔者；另有轉移飾物，名稱未確認'
 };
 for(const r of index.values())if(r.kind==='quest'){
  const f=r.facts||[];
  const reward=outcomes[r.id]||f.filter(([k])=>/酬金|獎勵|稱號|探索費|玩家舊記/.test(k)&&!k.startsWith('前置')).map(([k,v])=>k==='玩家舊記'?v:k==='舊版酬金'||k==='舊版獎勵'?v:k+'：'+v).join('；');
  const recorded=f.filter(([k])=>/^(適用階級|前置階級|前置稱號|等級要求)$/.test(k)).map(([k,v])=>k+'：'+v).join('；');
  const condition=[requirements[r.id],recorded].filter(Boolean).join('；');
  r.questPreview={reward:reward||'獎勵未確認',condition:condition||'前置及等級未確認'};
 }
 const effects={
  'quest-adventurer':[
   ['重練得星','玩家版本已實測：轉職後再次升至曾到過的整十級，仍可取得可分配的技能星。'],
   ['角色等級','降至 30 級（玩家提供版本）；舊版攻略另記為 15 級。','novice','dock-ranks'],
   ['能力值','舊版記錄顯示能力值下降；30 級版本的扣減方式尚未確認。','novice','dock-ranks'],
   ['技能星數','已取得的技能星數不變，無須重新累積。','dock-ranks','control']
  ],
  'quest-explorer':[
   ['重練得星','玩家版本已實測：轉職後再次升至曾到過的整十級，仍可取得可分配的技能星。'],
   ['技能','保留原有三項技能。第 19 站拜訪的導師決定新增的第四項技能。','wind-ranks','kimo-ranks'],
   ['角色等級','轉職前等級減半（玩家提供版本）。奇數等級的取整方式尚未確認。'],
   ['能力值','各項屬性的扣減幅度未確認；等級減半不等於能力值減半。','control']
  ],
  'quest-hero':[
   ['重練得星','玩家版本已實測：轉職後再次升至曾到過的整十級，仍可取得可分配的技能星。'],
   ['角色等級','三轉後等級減半，已確認。奇數等級如何取整尚未確認。'],
   ['能力值','轉職後各項屬性的扣減幅度尚未確認；等級減半不等於能力值減半。','control'],
   ['稱號','黑、白兩島均可升為勇者。擊敗黑島支配者可獲「闇之繼承者」稱號；擊敗白島支配者則獲「光之繼承者」。','dock-ranks'],
   ['回村能力','升階後與國王身後的魔女交談，可學會勇者言靈，傳送至最後一次記錄位置的長老身旁。','kimo-ranks','dock-ranks']
  ]
 };
 for(const [id,rows] of Object.entries(effects)){
  const record=index.get(id);
  record.rankEffects=rows;
  record.sources=[...new Set([...record.sources,...rows.flatMap(([, ,...sources])=>sources),'control'])];
 }
 index.get('quest-adventurer').status='disputed';
 for(const r of index.values())if(r.accounts?.length&&r.status==='archive')r.status='disputed';
 db.statuses.disputed='舊表有差異';
 db.updated='2026-11-18';
 db.gaps.quest='已整理初始島差事、拉蘭公會委託、三次升階及死神三篇；活動委託、版本限定條件及獎品機率仍待核。';
 db.gaps.monster='已整理部分任務首領及已知掉落；未建立全怪物表或假定刷新點。';
 db.gaps.system='已補入通緝犯賞金兌換；各版本懸賞、技能與限時活動仍有缺項。';
 // Ordered floor transitions from the old quest guide, not verified walking lines.
 // Coordinates are floor-local: descending and ascending can visit different parts of the same floor.
 const ice=window.LS2IceBlack;
 const heroRoutes=[
  {key:'black',title:'黑島路線',when:'舊攻略：夜間入門',style:'適合物理近戰',
   legs:[
    ['冰原黑門（#1600）','現行資料的黑門觸發格是'+ice.xy(ice.gate.xy)+'。'+ice.gate.status+' 法爾拉修洞窟、夜間入門及島上東 365／南 249 均見於舊攻略，不是已核對的現行路線。'],
    ['黑之島（#402）→ 黑之神殿','現行入口是 #402 '+ice.templeTiles+'，落在南翼 B1 #9000 '+ice.xy(ice.temple.to.xy)+'。同一路口回島：#9000 '+ice.xy(ice.temple.back.from)+' → #402 '+ice.xy(ice.temple.back.to)+'。其餘逐層與黑之塔走法保留作舊攻略。'],
    ['黑之間 · 闇之支配者','黑之塔下至 B6 再折返上行，到 B4 的魔法陣。入陣前可先與回復石像交談。首領不受魔法傷害，建議由近戰隊員貼身攻擊。勝出後可獲「闇之繼承者」；掉落闇黑戒指，防禦值未確認。']
   ],
   maps:[['葛莉尼亞黑門',ice.gate.href],['黑之島資料',ice.islandHref],['黑之神殿現行入口',ice.templeHref],['法爾拉修洞窟舊圖','#/maps/archive-farumirazi-1'],['黑之島舊圖',base+'ls2-mickis/lsdata/lsmap3s.html'],['黑之神殿舊圖','#/maps/archive-black-temple-1'],['黑之塔舊圖','#/maps/archive-black-tower-1']],
   floors:[
    ['黑之神殿',[
     ['B1 下行','50,50','73,69'],['B2 下行','73,69','25,88'],['B3 下行','24,88','39,88'],['B4 下行','39,88','56,86'],
     ['B5 下行','57,87','10,65'],['B6 下行','10,66','136,39'],['B7 下行','136,39','14,85'],['最底層','14,85','91,4','上樓'],
     ['B7 上行','91,4','59,13','上樓'],['B6 上行','59,13','67,82','上樓'],['B5 上行','67,82','30,39','上樓'],
     ['B4 上行','30,39','39,93','上樓'],['B3 上行','39,93','82,76','上樓'],['B2 上行','82,76','23,85','上樓'],['B1 上行','23,85','94,4','回到島上']
    ]],
    ['黑之塔',[
     ['B1 下行','55,7','51,50'],['B2 下行','57,53','24,16'],['B3 下行','13,10','38,34'],['B4 下行','45,37','33,13'],
     ['B5 下行','16,1','52,43'],['B6','55,54','30,14','上樓'],['B5 上行','23,26','33,27','上樓'],['B4 上行','33,30',null,'找魔法陣，進入黑之間']
    ]]
   ],stats:'HP 100,000；MP 100,000；ATK 1,000；DEF 1,000。'
  },
  {key:'white',title:'白島路線',when:'日間入門',style:'適合魔法攻擊',
   legs:[
    ['南沙漠 → 白之島','由葛樊山脈通道東 1376、南 568–569 一端進入，通過內部的守衛門，從東 1273、南 670 一端離開。向東找時空門（東 1399、南 732），日間進門，往右下出口到白之島（東 62、南 67）。'],
    ['白島地下道 → 白之塔','由東 108、南 111 進入地下道，從 B3 往上到 B1。返回地面（東 169、南 142）後，沿島邊前往白之塔（東 341、南 81）。塔內首次到 3F 時，要先回 2F，再從另一處登上 3F。'],
    ['白之間 · 光之支配者','在白之塔 15F 由魔法陣進入白之間，擊敗魯法斯。物理武器無效，建議以法術遠攻，例如追跡類法術。勝出後可獲「光之繼承者」；掉落 SPACE 魔石。']
   ],
   maps:[['葛樊山脈通道地圖','#/maps/archive-govan-1'],['白之島地圖',base+'ls2-mickis/lsdata/lsmap4s.html']],
   floors:[
    ['白島地下道',[['B3','13,14','65,23','上樓'],['B2','33,18','64,39','上樓'],['B1','28,64','32,19','回到島上']]],
    ['白之塔',[
     ['1F','7,45','83,45','上樓'],['2F 第一段','79,43','21,42','上樓'],['3F 第一段','18,39','40,38','下樓'],
     ['2F 第二段','38,43','56,42','上樓'],['3F 第二段','56,42','75,7','上樓'],['4F','68,7','6,35','上樓'],
     ['5F','13,22','48,44','上樓'],['6F','49,47','8,4','上樓'],['7F','13,6','34,45','上樓'],['8F','34,45','13,3','上樓'],
     ['9F','10,7','25,11','上樓'],['10F','22,12','38,39','上樓'],['11F','34,33','7,4','上樓'],['12F','6,4','26,28','上樓'],
     ['13F','24,23','7,4','上樓'],['14F','7,6','19,4','上樓'],['15F','15,5','8,10','由魔法陣進入白之間']
    ]]
   ],stats:'HP 130,000；DEF 10,000；MP 未記載。'
  }
 ];
 window.LS2QuestResearch={heroGuide(r,e,icon){
  if(r.id!=='quest-hero')return '';
  const floorTable=([dungeon,rows])=>`<details class="reference-disclosure hero-floors"><summary>${e(dungeon)}逐層座標（舊攻略 · ${rows.length} 段）</summary><div class="reference-body">
   <p>座標依次為東、南。以下是舊攻略記錄，不代表現行轉圖座標或已核對的步行線。</p>
   <table><thead><tr><th scope="col">樓層</th><th scope="col">落點</th><th scope="col">轉場位置</th><th scope="col">動作</th></tr></thead><tbody>
   ${rows.map(([level,from,to,move='下樓'])=>`<tr><th scope="row">${e(level)}</th><td>${e(from)}</td><td>${e(to??'未確認')}</td><td>${e(move)}</td></tr>`).join('')}
   </tbody></table></div></details>`;
  return `<section class="detail-section hero-guide" aria-labelledby="hero-guide-title">
   <h2 id="hero-guide-title">三轉路線</h2>
   <p class="hero-ready"><strong>出發前：</strong>需已升為探險家。舊版記載 70 級可轉，並建議 80 級以上；現行最低等級未確認。建議先補足藥品，組隊時安排可協助復活的隊友。</p>
   ${heroRoutes.map(p=>`<section class="hero-route" aria-labelledby="hero-${p.key}">
    <header><h3 id="hero-${p.key}">${e(p.title)}</h3><span>${e(p.when)} · ${e(p.style)}</span></header>
    <ol class="quest-steps">${p.legs.map(([name,text])=>`<li><strong>${e(name)}</strong><p>${e(text)}</p></li>`).join('')}</ol>
    <ul class="hero-route-maps" aria-label="${e(p.title)}地圖">${p.maps.map(([title,href])=>`<li><a href="${e(href)}"${href.startsWith('https:')?' target="_blank" rel="noopener noreferrer"':''}>${icon('map')}${e(title)}</a></li>`).join('')}</ul>
    ${p.floors.map(floorTable).join('')}
    <details class="reference-disclosure"><summary>首領數值（舊版）</summary><div class="reference-body"><p>${e(p.stats)}</p></div></details>
   </section>`).join('')}
   <section class="hero-finish"><h3>返回拉蘭完成升階</h3>
    <ol class="quest-steps">
     <li>首領倒下後，先拾取掉落物。舊版記錄約有 10–15 秒，之後會傳回拉蘭王宮。</li>
     <li>跟國王交談升為勇者。舊版記載獎勵為 1,000,000 G；玩家伺服器另有定存的回報。</li>
     <li>與國王身後的魔女交談，學習<a href="#/catalogue/systems?entry=word-magic">返回最後記錄點的言靈</a>。</li>
    </ol>
   </section>
  </section>`;
 },rankEffects(r,escape){
  if(!r.rankEffects)return '';
  const link=id=>{const s=db.sources[id];return `<a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.name)}</a>`;};
  const first=r.id==='quest-adventurer';
  const notes=`<details class="reference-disclosure"><summary>備註：升階數值與來源</summary><div class="reference-body">${first?`<p>${link('novice')}與${link('dock-ranks')}均記載一轉後等級降至 15 級。遊戲碼頭另指能力回到 15 級水平，不代表每項變成 15 點。</p>`:''}<p>${link('control')}將升階概括為等級、屬性減半，技能星數不變，但沒有指明轉數或版本。${first?'玩家提供的版本為 30 級，不能將兩種記錄當作相同規則。':'玩家已實測轉職後重練仍可取得技能星；屬性扣減幅度及原有星數的變化屬另兩項規則。'}</p><ul>${r.rankEffects.map(([label,,...sources])=>`<li>${escape(label)}： ${sources.length?sources.map(link).join(' · '):'玩家提供的版本記錄'}</li>`).join('')}</ul></div></details>`;
  const rows=`<dl>${r.rankEffects.map(([label,text])=>`<div><dt>${escape(label)}</dt><dd>${escape(text)}</dd></div>`).join('')}</dl>${notes}`;
  return (window.LS2StarPlan?.feature(r.id)||'')+(r.mentors?`<details class="rank-effects rank-fold"><summary><b>二轉後的角色變化</b><span>玩家版本：等級減半 · 新增第四項技能</span></summary>${rows}</details>`:`<section class="rank-effects" aria-labelledby="rank-effects-title"><h2 id="rank-effects-title">升階後的角色變化</h2>${rows}</section>`);
 },roster(r,escape){
  if(!r.mentors)return '';
  const src=db.sources['kimo-ranks'];
  return `<details class="reference-disclosure quest-roster"><summary>十九位技能師：地點及出現時段</summary><div class="reference-body"><p>時段整理自<a href="${escape(src.url)}" target="_blank" rel="noopener noreferrer">幻殺傭兵團的日夜表</a>。請將教授目標技能的導師留到最後，無須依照表格順序拜訪。</p><table><thead><tr><th scope="col">技能師</th><th scope="col">舊版位置</th><th scope="col">出現時段</th></tr></thead><tbody>${r.mentors.map(([skill,name,place,when])=>`<tr><th scope="row">${escape(skill)}<small>${escape(name)}</small></th><td>${escape(place)}</td><td>${escape(when)}</td></tr>`).join('')}</tbody></table></div></details>`;
 },accounts(r,escape){
  return r.accounts?.length?`<details class="reference-disclosure quest-accounts"><summary>備註：原始記錄差異</summary><div class="reference-body"><dl class="facts">${r.accounts.map(([key,value])=>{
   const s=db.sources[key];return `<div><dt><a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.name)}</a></dt><dd>${escape(value)}</dd></div>`;
  }).join('')}</dl></div></details>`:'';
 }};
})();
