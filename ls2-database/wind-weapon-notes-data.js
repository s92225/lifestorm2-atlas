'use strict';
// Factual summaries keyed by the exact equipment name within each source table.
// D points to a named monster; L retains an incomplete clue without asserting a drop.
(() => {
 const G=(place,id)=>['購買',place+'販售。',id];
 const D=(id,monster,place)=>['怪物掉落',monster+' · '+place,id,{monster,place}];
 const I=className=>['初始裝備',className+'的初始裝備。'];
 const C=(text,id)=>['寶箱',text,id];
 const E=target=>['賞金交換','以通緝犯「'+target+'」的魂魄換取。'];
 const V=text=>['節慶活動',text];
 const L=text=>['入手線索',text];
 const U=text=>['入手未確認',text];
 const N=['入手未記載','原表備註空白，未列入手方式。'];
 const X=['入手未記載','原表未列入手方式。'];
 const T=text=>['稱號',text];
 const A=text=>['追加效果',text];
 const R=text=>['抗性',text];
 const S=text=>['附加狀態',text];
 const O=text=>['裝備限制','只限'+text+'。'];
 const F=text=>['版本／條件',text];
 const W=['武器分類','屬傳說武器。'];
 const treasure=C('參加尋寶活動，可從髒污的箱子取得。');
 const treasureUnsure=C('參加尋寶活動取得；是否在髒污的箱子內未確認。');
 const hair=V('舊版新年活動以頭髮換取。');
 const laran=G('拉蘭王都','laran'),firna=G('菲爾那村','firna'),sais=G('賽斯','sais'),vester=G('威斯塔村','vester');
 const iku=G('伊庫'),redrod=G('雷德羅特村','redrod'),nier=G('涅爾村','nier'),ho=G('賀村');
 const sor=G('索尼爾市街'),ruine=G('魯伊涅村'),north=G('北滅哈布村'),south=G('南滅哈布村'),selent=G('賽連特鎮');
 const swendi=G('斯溫蒂'),noisun=G('諾伊森村'),cre=G('克雷尼亞村'),ely=G('艾略茲鎮');
 const soldier=T('穿齊士兵套裝可得「王宮士兵」。'),noble=T('穿齊貴族套裝可得「非貴族」。');
 const gold=T('穿齊黃金套裝可得「暴發戶戰士」。'),silver=T('穿齊白銀套裝可得「白銀騎士」。'),crystal=T('穿齊水晶套裝可得「水晶騎士」。');
 const fire=A('追加發動火炎。'),ice=A('追加發動凍刃。'),thunder=A('追加發動閃電。'),allRes=R('全抗性提高。');
 const fireRes=R('火抗性提高。'),iceRes=R('冰抗性提高。'),lightningRes=R('雷抗性提高。');
 const archer=O('弓箭手'),fighter=O('武道家'),axeUser=O('斧使'),spearUser=O('槍手'),swordUser=O('劍士');
 const satan=D('drop-ruin-satan','撒旦','古代遺跡最下層');
 const black=D('drop-black-dragon','黑龍','火山'),silverDragon=D('drop-silver-dragon','銀龍','白之塔 14 樓');
 const iceTrooper=D('drop-ice-trooper','冰雪巨人兵','法爾拉修洞窟');
 const haka=D('drop-haka-giant','困惑巨人','艾卡神殿'),sandMummy=D('drop-sand-mummy','米拉男','沙漠');
 const legion=D('drop-legion','雷基歐恩','葛樊山脈'),timeDemon=D('drop-time-demon','魔','時空城');
 const houseTitle=T('穿齊主婦套裝可得稱號：男性為「主夫」，女性為「主婦」。');
 window.LS2WindWeaponNotes={
  bow:{
   '生鏽的弓':[[C('參加尋寶活動取得。')]],
   '破魔箭':[[hair]],'彈弓':[[firna]],
   '吹箭':[[D('drop-monster-orc','歐庫','原表未列地點')]],
   '弓箭':[[iku]],'連射弓':[[G('塔奇村')]],'長弓':[[vester]],'輕十字弓':[[sais]],
   '貴族之弓':[[laran],[noble]],'士兵之弓':[[laran],[soldier]],'重彈弓':[[sais]],'十字弓':[[sais]],
   '戰士之弓':[[nier]],'鋼之弓':[[laran]],
   '凍氣之弓':[[D('drop-frost-golem','艾斯葛雷姆','希魯溫附近')],[A('追加發動冰刃。'),iceRes]],
   '妮依迪普之弓':[[ho]],'不錯的弓':[[ely]],'殺手之弓':[[sor]],'黃金之弓':[[north],[gold]],
   '重十字弓':[[ruine]],'破魔之弓':[[satan],[T('與托巴斯的戒指一同裝備可得「弓鮮大聖」。')]],
   '翼之弓':[[G('希魯村')]],'雙十字弓':[[ruine]],'白銀之弓':[[swendi]],
   '米斯理魯之弓':[[D('drop-ice-lizard','冰結龍人','冰洞窟')]],
   '血之弓':[[L('原表指向葛樊山脈的殭屍系敵人，未指明是哪一隻。')],[archer]],
   '水晶槍弓':[[iceTrooper],[crystal]],'賢者之弓':[[black]],'精靈之弓':[[silverDragon],[allRes]],
   'Blue steel':[[timeDemon],[archer,ice]],'奈基亞賈克斯':[[timeDemon],[archer,thunder]],
   '瑪魯貝里克':[[D('drop-pg001','PG-001-0','欺瞞神殿')],[archer,A('追加發動大火炎。')]],
   '閃光風暴':[[E('吉維')],[allRes,archer,T('裝備後可得「閃光射手」。')]]
  },
  claw:{
   '生繡的爪':[[treasureUnsure]],'軍手':[[redrod]],'手套':[[I('武道家'),iku],[T('原表列有「拳擊手」。')]],
   '手編的手套':[[firna]],'刺手套':[[iku]],'小護手':[[iku]],'手斧':[[sais]],'鐵拳':[[laran]],
   '格鬥手套':[[sais]],'鐵爪':[[laran]],'戰鬥手套':[[laran]],
   '鉤爪':[[D('drop-forest-saur','弗雷斯特・撒烏爾','威斯塔村北部森林')]],
   '熱血男魂':[[D('wind-richard-west','西健理查德','原表未列地點')],[T('男性角色可得「男子漢」。')]],
   '貓爪':[[ho],[T('男性角色可得「貓男」，女性角色可得「Cat Woman」。')]],
   '火炎爪':[[sandMummy],[fire,R('抗性提高；原表未寫明屬性。')]],
   '冰爪':[[X],[ice]],
   '殺手之爪':[[D('drop-glass-beast','Glassbeast','威斯塔村周圍')]],
   '粉碎敲擊':[[D('wind-tosumein','托斯美恩','原表未列地點')]],
   '黃金爪':[[north],[gold]],'阿撒西恩爪':[[sor],[T('原表列有「暗殺者」。')]],
   '虎爪':[[cre]],'金屬爪':[[haka]],'忍者護手':[[satan]],'修羅之爪':[[sandMummy]],
   '巴庫那庫':[[south]],'切風爪':[[ruine]],'銀爪':[[noisun],[silver]],
   '海盜鉤爪':[[treasureUnsure],[T('原表列有「海盜親戚」。')]],
   '焦血燄魂':[[E('卡拉米迪・米魯基')],[A('追加發動大火炎。'),fireRes,T('原表列有「燃燒之拳」。')]],
   '獸爪':[[D('wind-terrible-beast','Terrible Beast','黑之神殿')]],
   '水晶爪':[[D('drop-ice-trooper','冰雪巨人兵','法爾拉修洞窟（此件記錄對地點有疑問）')],[fighter,allRes,crystal]],
   '賢者之爪':[[black]],'精靈之爪':[[silverDragon],[allRes]],'血之爪':[[legion],[fighter]],
   '貓掌（右）':[[selent],[T('裝備後，男性可得「貓衛門」，女性可得「貓娘」。')]],
   '旋風之爪 DC增加':[[D('wind-kirikari','希卡里卡怪','黑之神殿'),E('拉比特・法特')],[fighter,T('搭配多魯哥的戒指可得「爪獄武天」。'),F('原表標為 DC 版新增。')]],
   '聖誕老公公的手':[[D('drop-santa','聖誕老人','聖誕活動期間')],[thunder,lightningRes,T('原表列有「雷鬥士Santa的弟子」；穿齊 Santa 套裝可得「繼承Santa之名者」。')]],
   '毒手':[[D('wind-noisy-demon','吵鬧的惡魔','疑在葛樊山脈的小屋；未確認')],[fighter]],
   '惡魔之爪 DC增加':[[E('拖魯・阿貝庫斯')],[S('混亂。'),F('原表標為 DC 版新增。')]],
   '鐵血鋼魂':[[E('雷冥帝霸炎功')],[fighter,T('原表列有「不動搖的信念」。')]],
   '螳螂的爪':[[treasureUnsure],[T('原表列有「螳螂刃拳士」。')]],
   '沸血漢魂':[[X],[W,A('自動回復；原表未列回復量。'),F('原表標為 DC 版新增。')]]
  },
  axe:{
   '錆びた斧':[[treasure]],
   '杵':[[V('舊版新年活動期間，與巫女交談領取。')],[A('可用於搗年糕；原表記放在地上會消失。')]],
   '釘槌':[[G('バーグ村（中文地名未確認）')]],'石斧':[[I('斧使'),nier]],'十字鎬':[[redrod]],'骨斧':[[iku]],
   '金槌':[[D('wind-undersea-andaseekuna','アンダーシークナ','海底洞窟')],[T('原表列有「大工」。')]],
   '鋤頭':[[D('wind-staff-tail-absinder','テールアブシンダー','欺瞞神殿')]],
   '手斧':[[L('原表指向拉蘭王都，並列有售價；未寫出店名。')]],
   '槌矛':[[sais]],'樵夫之斧':[[nier]],'士兵之斧':[[laran],[soldier]],'貴族之斧':[[laran],[noble]],
   '大板斧':[[ho]],'鋼之斧':[[laran]],'戰鎚':[[vester]],
   '鏈枷':[[D('wind-gob-assault','ゴブアサルト','阿魯達那王之墓 8 樓')]],
   '火炎十字鎬':[[north],[fire,fireRes]],'寒冰十字鎬':[[swendi],[ice,iceRes]],
   '火焰之斧':[[D('wind-sand-golem','沙地巨人（サンドゴーレム）','沙漠')],[fire,fireRes]],
   '寒冰之斧':[[N]],'闊斧':[[sais]],'黃金十字鎬':[[north],[gold]],'黃金斧':[[north],[gold]],
   '六尺十字鎬':[[ely]],'鐵球鏈枷':[[ruine]],'巨型手斧':[[south]],'白銀十字鎬':[[noisun],[silver]],
   '巨斧':[[ely]],'海盜之斧':[[G('奇特米村')],[T('原表列有「海盜」（バイキング）。')]],
   '重型斧':[[N]],'大馬士革鋼刃斧':[[haka]],
   '祝福的鎚矛':[[E('ハーディーン'),treasure]],
   '魔力十字鎬':[[satan],[T('穿齊秘銀套裝可得「秘銀騎士」（ミスリルナイト）。')]],
   '嗜血之斧':[[D('wind-staff-casualties','カジュアルティーズ','葛樊山脈')],[axeUser]],
   '水晶之斧':[[iceTrooper],[axeUser,allRes,crystal]],
   '賢者之斧':[[D('wind-mirage-gob','ミラージュゴブ','探索之門')]],'精霊之斧':[[silverDragon],[allRes]],
   '魔咒之斧':[[D('wind-staff-golden-trooper','金色巨人兵','此件記錄未列地點')],[axeUser,ice]],
   '太陽之斧':[[E('トゥルー・アーペクス')],[axeUser,A('回復 20–30 HP。')]],
   '轟天斧':[[X],[axeUser,T('搭配藍寶石戒指可得「斧絕霸王」。')]],
   '頭蓋骨鎚':[[D('wind-stale-cyclops','ステイルサイクロプス','尼斯島')],[axeUser]],
   '神之槌':[[X],[W,T('原表列有「獲授神之鎚者」（神の鎚を授かりし者）。'),axeUser]],
   '死神巨鎌':[[X],[W,T('原表列有「死神」。')]]
  },
  spear:{
   '生鏽的槍':[[treasureUnsure]],'竹槍':[[I('槍手'),G('巴依古村')]],'標槍':[[laran]],'短槍':[[N]],
   '魚叉':[[D('drop-jungle-makara','瑪卡拉（MAKARA）','疑在叢林；未確認')]],
   '普通的槍':[[C('冒險道場內的寶箱。','dojo')]],'輕的槍':[[iku]],'門松':[[hair]],'古代的槍':[[satan]],
   '士兵的槍':[[laran],[soldier]],'貴族的槍':[[laran],[noble]],'長槍':[[sais]],'鐵槍':[[vester]],
   '雉刀':[[D('wind-richard-fighter','鬥士理查德','原表未列地點')],[T('裝備後可得「巴御前」。')]],
   '鋼槍':[[sais]],'庫瑪迪':[[sais]],'矛':[[nier]],'蛇槍':[[N]],'回馬槍':[[N]],'短矛':[[N]],
   '朱槍':[[L('賽斯附近的布拉斯烏茲持有；是否掉落未確認。')],[F('原表標為 DC 版修正。')]],
   '戟':[[L('原表記賽斯附近，未列持有者或取得途徑。')],[F('原表標為 DC 版修正。')]],
   '火燄槍':[[D('drop-dry-bone','乾骨兵','沙漠')],[fire,fireRes]],
   '凍氣槍':[[D('drop-hellflam','Hellflam','史文迪洞窟')],[ice,iceRes]],
   '三叉戟':[[sor]],'重的矛':[[ruine]],'黃金槍':[[north],[gold]],'多萊伊戟':[[G('希爾村')]],
   '多拉恩奇萊薩':[[D('drop-ice-hidoran','希多拉恩（HIDORAN）','冰之洞窟 B4')],[S('麻痺。')]],
   '哈魯巴特':[[cre]],'大薙刀':[[E('拉比特・拉特')],[T('原表列有「巴御前」。')]],
   '不錯的槍':[[ely]],'銀槍':[[noisun],[silver]],'血之槍':[[legion],[spearUser]],
   '蛇腹槍':[[D('drop-blue-dragon','藍龍','火山')]],'水晶槍':[[iceTrooper],[allRes,crystal]],
   '賢者之槍':[[black]],'精靈之槍':[[silverDragon],[allRes]],
   '捕蟲網':[[selent],[T('穿齊捕蟲套裝可得「昆蟲採集家」。')]],'拖把':[[selent],[houseTitle]],
   '巴依爾魯巴斯達槍':[[E('黃泉皇子怨冥'),C('亦有舊版尋寶活動的取得記錄，未列箱子。')],[R('全抗性降低。'),T('搭配「庫魯薩依達斯凱普」可得「聖槍戰士」；搭配裝備名稱未確認。')]],
   '傳說中的槍':[[X],[W,spearUser,T('裝備後可得「被授與神之槍者」。'),A('原表將追加發動記為「無屬性、貫通、冰」；三者的關係未確認。')]]
  },
  sword:{
   '羽子板':[[V('舊版新年活動以御神籤換取。')]],'錆びた剣':[[treasure]],'水果刀':[[firna]],
   '短刀':[[I('劍士')]],'狩獵用刀':[[redrod]],'短劍':[[D('little-ghost','鬼小僧','隆特尼亞北部')]],
   '藍波刀':[[firna]],'西洋劍':[[iku]],'小太刀':[[C('冒險道場內的寶箱。','dojo')]],
   '細身短劍':[[N]],'巴爾巴洛劍':[[['購買','將巴爾巴洛礦石交給迪克後，在迪克的店購買。','quest-mine']]],
   '苦無':[[D('gee-dark-spider','闇蜘蛛','隆特尼亞地下道')]],
   '鋸子':[[D('gee-dil','テールアブシンダー','欺瞞神殿')]],
   '軍刀':[[sais]],'鯊魚刀':[[['購買','拉蘭與索尼爾之間的船上販售。']]],'長劍':[[laran]],'海賊彎刀':[[sais]],
   '長匕首':[[vester],[T('搭配雪駄可得「任俠」。')]],'士兵之劍':[[laran],[soldier]],'突刺之劍':[[sais]],'鋼之剣':[[laran]],
   '古代之劍':[[N]],'戰士之劍':[[N]],'護手刃':[[N]],'葛布林剋星':[[N]],'貴族之劍':[[N]],
   '針線':[[redrod],[T('原表列有「漫才師」。')]],'焰之劍':[[south],[fire,fireRes]],'冰之劍':[[swendi],[ice,iceRes]],
   '士兵小刀':[[D('gee-grey-giant','クレイゴーレム','原表未列地點')]],
   '護手利刃':[[D('wind-shine-scale','シャインスケイル','叢林深處')]],
   '魔法短刃':[[G('庫拉達村')]],'青龍刀':[[N]],'青劍':[[N]],'殺手短刃':[[N]],'闊劍':[[laran]],
   '碎鐵劍':[[sor]],'黃金劍':[[north],[gold]],
   '大地之剣':[[D('gee-earth-giant','土塊巨人','原表未列地點')]],
   '小烏丸':[[E('艾雷坊特斯（エレファントス）')],[swordUser]],'神殿之劍':[[sor]],'兩用劍ド':[[south]],
   '銀劍':[[N]],'巨劍':[[N]],'斷風刃':[[D('gee-sickle','鐮鼬','魯伊涅附近等地')]],
   '虎徹':[[D('gee-time-blade','刃','時空城')],[swordUser]],'金屬劍':[[haka]],'雙刃大砍刀':[[ruine]],
   '漆黒之剣':[[D('gee-ruins-curse','古代之咒','古代遺跡')]],
   '雷之劍':[[D('gee-nameless-demon','無名惡魔','斯溫蒂洞窟最下層')],[A('追加發動電擊。'),lightningRes]],
   '魔力之劍':[[N]],'巨魔劍':[[C('龍之巢的寶箱。')]],
   '古羅馬短劍':[[D('gee-white-green-dragon','綠龍','白之島')]],
   '阿修羅':[[D('gee-otherworld','異界之者','黑之島')],[swordUser]],
   '鏡之劍':[[D('drop-silver-giant','白銀巨人兵','黑之神殿 8 樓')],[allRes,swordUser]],
   '嗜血之劍':[[D('gee-diet-company','デッド・カンパニー','葛樊山脈')],[swordUser]],
   '賢者之剣':[[black]],'水晶之劍':[[iceTrooper],[swordUser,allRes]],'精霊之剣':[[silverDragon],[allRes]],
   '大典田光世':[[D('drop-time-ghost','鬼','時空城')],[swordUser]],
   '闇之剣':[[E('奈依特枚亞（ナイトメア）')],[S('黑暗。'),swordUser,T('原表列有「闇使い」。')]],
   '菊一文字':[[D('wind-terror-devil','テラーデビル','黑之神殿地上 1 樓')],[swordUser,T('男性角色可得「侍」。')]],
   '寶扇':[[selent],[allRes,T('穿齊夏日套裝可得「日本之夏」（日本の夏）。')]],
   '鐵針線せん':[[D('gee-undersea-fish','魚類敵人（三種之中未確認是哪一種）','海底洞窟')]],
   '大湯匙':[[selent],[houseTitle]],'撢子':[[selent],[houseTitle]],
   '空頭支票':[[selent],[T('穿齊兔女郎套裝後，男性可得「特級危險人物」，女性可得「兔女郎」（バニーガール）。')]],
   '菜刀':[[selent],[houseTitle]],
   '亂舞櫻':[[D('gee-kiruito','召喚獸基爾伊特','欺瞞神殿首領')],[A('追加發動鐮鼬。'),swordUser,T('女性角色搭配黑陽炎可得「春風の忍姫」。')]],
   '魔劍迪法恩蘇':[[U('原表明記入手方式不明。')]],
   'ブラッドサッカー':[[treasure],[A('吸收約 20 HP。'),swordUser,T('原表列有「血に飢えた剣士」。')]],
   '十六夜':[[E('裘邦・黑爾蓋斯（ジョパン・ヘルケス）')],[S('混亂。'),swordUser,T('男性角色可得「月下之劍鬼」，女性角色可得「月下之劍姬」。')]],
   '斷罪劍':[[D('wind-fear-beast','フィアービースト','地下神殿 9 樓')],[R('抗性提高；原表未寫明屬性。'),swordUser,T('搭配十字軍披風（クルセイダーズケープ）可得「聖戰劍士」。')]],
   'ファブニール':[[E('裘邦・黑爾蓋斯（ジョパン・ヘラケレス）')],[swordUser]],
   '村雨':[[D('gee-hikari','希卡利加卡亞庫莫諾','黑之神殿內部'),E('雷冥帝霸炎功')],[swordUser,T('女性角色搭配少女緞帶（乙女のリボン）可得「劍術少女」。')]],
   '村正':[[D('gee-diship','迪席普','黑之神殿 8 樓'),E('吉維（ジヴィ）')],[swordUser,T('原表列有「妖刀使い」。')]],
   '草薙之剣':[[X],[W]]
  }
 };
})();
