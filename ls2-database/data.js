(() => {
  const omega='https://omega.idv.tw/gif/LIFESTORM2/';
  const sources={
    wiki:{name:'Fandom｜地圖列表',note:'第 331 版原始座標表',url:'https://lifestorm2.fandom.com/zh/api.php?action=query&prop=revisions&rvprop=ids%7Ctimestamp%7Ccontent&rvslots=main&revids=331&format=json'},
    wind:{name:'風之樂園｜各村座標',note:'區域、設施與路線備註',url:omega+'lifestorm2.tw.to/002/002a.html'},
    wing:{name:'精靈聯盟｜地圖座標',note:'城鎮設施與座標對照',url:omega+'ls2_wingchord/map.html'},
    novice:{name:'天魂｜見習生攻略',note:'開通迷宮、跨海與升階',url:omega+'ls2_soul/novice.htm'},
    hk:{name:'沙威馬香港分站｜前往霍布蘭克',note:'地下迷宮五幅舊路線圖',url:omega+'ls2hk/down/down.html'},
    tunnel:{name:'遊戲碼頭｜海底隧道',note:'香腸樂園的海底隧道走法',url:omega+'ls2-mickis/lsdata/map/kaitei.jpg'},
    archive:{name:'奧米加論壇｜LS2Reader',note:'地圖備份及閱讀器',url:'https://omega.idv.tw/kdb120/viewthread.php?page=2&threadid=3389'},
    official:{name:'華義舊文｜樂園快報（論壇保留）',note:'初始島、道場、地下迷宮與海底通道',url:'https://omega.idv.tw/kdb120/viewthread.php?page=4&threadid=4364'},
    boat:{name:'奧米加論壇｜如何到達拉蘭',note:'赫普蘭葛乘船或由洋館徒步跨海',url:'https://omega.idv.tw/kdb120/viewthread.php?page=1&threadid=4364'},
    title:{name:'精靈聯盟｜稱號一覽',note:'任務稱號和取得條件',url:omega+'ls2_wingchord/title.html'},
    quests:{name:'Fandom｜任務列表',note:'隆特尼亞與葛利尼亞的任務條目',url:'https://lifestorm2.fandom.com/zh/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&titles=Quests&format=json'},
    items:{name:'天魂｜道具表',note:'任務道具與取得方式',url:omega+'ls2_soul/item.htm'},
    kimo:{name:'幻殺傭兵團｜新手寶典',note:'創角、技能及基本能力',url:omega+'ls22kimo/no12.htm'},
    control:{name:'沙威馬香港分站｜操作系統',note:'滑鼠移動、地圖視窗和階級',url:omega+'ls2hk/control/control.html'},
    staff:{name:'風之樂園｜武器：杖',note:'武器原有數值、販售地與階級',url:omega+'lifestorm2.tw.to/004/004a-3.html'},
    sword:{name:'風之樂園｜武器：劍',note:'武器原有數值、販售地與階級',url:omega+'lifestorm2.tw.to/004/004a-6.html'},
    gems:{name:'遊戲碼頭｜魔法寶石',note:'魔石取得方式',url:omega+'ls2-mickis/lsdata/lsprecious1.html'},
    beginner:{name:'卡哇伊樂園｜新手入門',note:'練功區與怪物記錄',url:omega+'ls2-newtokyo/001.html'},
  };
  const types={
    place:{label:'地點',english:'PLACES',icon:'pin'},
    map:{label:'地圖',english:'MAPS',icon:'map'},
    quest:{label:'任務與升階',english:'QUESTS',icon:'flag'},
    item:{label:'道具與裝備',english:'ITEMS',icon:'box'},
    monster:{label:'怪物',english:'ENCOUNTERS',icon:'target'},
    system:{label:'遊戲系統',english:'SYSTEMS',icon:'grid'},
  };
  const regions={londinia:'隆特尼亞',grenia:'葛利尼亞',between:'跨島／地下',general:'不限區域'};
  const statuses={checked:'已對照',archive:'舊攻略記錄',conflict:'座標有分歧',partial:'資料未齊'};
  const P=(id,title,region,xy,summary,extra={})=>({
    id,title,kind:'place',region,xy,summary,sources:['wiki','wind'],status:'checked',...extra
  });
  const Q=(id,title,region,summary,steps,related,sources,extra={})=>({
    id,title,kind:'quest',region,summary,steps,related,sources,status:'archive',...extra
  });
  const I=(id,title,region,tag,summary,facts,related,sources,extra={})=>({
    id,title,kind:'item',region,tag,summary,facts,related,sources,status:'archive',...extra
  });
  const M=(id,title,region,summary,facts,related,sources,extra={})=>({
    id,title,kind:'monster',region,summary,facts,related,sources,status:'archive',...extra
  });
  const S=(id,title,summary,facts,related,sources,extra={})=>({
    id,title,kind:'system',region:'general',summary,facts,related,sources,status:'archive',...extra
  });
  const D=(id,title,mapId,key,summary,entry,exit,related,extra={})=>({
    id,title,kind:'map',region:'between',mapId,map:key,summary,entrance:entry,exit,
    sources:['archive','hk','novice'],status:'checked',related,...extra
  });
  const records=[
    P('dojo','冒險道場','londinia',[186,166],'初始之島的試煉。取得太鼓判後，再由同一地面入口進入地下迷宮。',{
      aliases:['新手冒險道場','地下道入口'], sources:['boat','novice','official','archive'],status:'conflict',
      variants:[{xy:[187,167],source:'novice'},{xy:[186,168],source:'official'}],
      note:'三個數值都指同一入口區；入口物件位於 (186,166)。道場室內地圖編號未確認。',
      related:['quest-dojo','map-west1','unexplored-dojo']
    }),
    I('scale','光輝魚鱗','grenia','任務道具','見習生升為冒險者所需的道具。到涅爾附近尋找黃金魚人。',[['取得','黃金魚人掉落'],['用途','交給輪迴之間的神官']],[ 'gold-fish','quest-adventurer','reincarnation' ],['items','novice'],{aliases:['黃金魚鱗']}),
    P('laran','拉蘭城','grenia',[687,1268],'葛利尼亞王都。可由赫普蘭葛乘船到達；城內可找商店、銀行等設施。',{
      aliases:['拉蘭','王城拉蘭','王都拉南','ラナン'],status:'conflict',sources:['wiki','wing','wind','novice'],
      variants:[{xy:[688,1270],source:'wing'},{xy:[686,1268],source:'novice'}],
      note:'座標表記的落點略有差異；城鎮及海港入口要分開查。',
      related:['laran-pier','reincarnation','port','quest-adventurer','long-sword']
    }),
    P('port','赫普蘭葛村','londinia',[242,69],'初始島北面港都；舊版船費 500G，可乘船去拉蘭。',{
      aliases:['霍布蘭克','霍布蘭格','赫普蘭葛港','赫普蘭葛'],sources:['wiki','boat','novice'],
      facts:[['交通','渡船往拉蘭（舊攻略：500G）']], related:['quest-cross','north-exit','laran','cage-staff']
    }),
    P('manor','古老的洋館','londinia',[158,40],'隆特尼亞地面入口，可經此通往葛利尼亞的海底隧道。',{
      aliases:['老舊的別墅','古老的洋房','海底隧道入口'],status:'conflict',sources:['novice','wind','boat','official'],
      variants:[{xy:[157,40],source:'boat'},{xy:[158,41],source:'official'}],
      related:['map-sea','landfall','quest-cross']
    }),
    M('gold-fish','黃金魚人','grenia','葛利尼亞北上涅爾一帶，座標為出沒範圍參考，並非固定刷新格。',[['已知掉落','光輝魚鱗']],[ 'scale','quest-adventurer','nier' ],['novice','items','wing'],{xy:[1185,814],status:'checked',aliases:['黃金色魚人','魚人']}),
    Q('quest-cross','由隆特尼亞前往拉蘭','between','通過地下迷宮返回島北面，可以選擇乘船或經海底隧道。',[
      '完成冒險道場，帶著太鼓判再入同一地面入口。','由 B1 西側出發，經 B2 西側、B3、B2 東側，再由 B1 東側返回地面。',
      '乘船可從赫普蘭葛港出發，舊版船票為 500 G；步行則從古老的洋館進入海底隧道。'
    ],['quest-dojo','map-west1','port','manor','map-sea','laran'],['novice','boat','hk'],{map:'b1-west',status:'checked',aliases:['前往葛利尼亞','去大陸','跨島']}),
    Q('quest-dojo','取得冒險師匠太鼓判','londinia','完成道場先解鎖通往初始島北方的地下迷宮。',[
      '到隆特尼亞地面的冒險道場入口。','通過試煉，到出口與冒險師匠交談，取得稱號。',
      '回到地面，再由同一入口進地下迷宮。'
    ],['dojo','map-west1','quest-cross','small-blade'],['novice','title','official']),
    Q('quest-adventurer','升階：見習生 → 冒險者','grenia','取得光輝魚鱗後，前往拉蘭城的輪迴之間，交給神官即可升為冒險者。',[
      '到拉蘭王宮後方，經地道去輪迴之間尋找神官。','到涅爾附近尋找黃金魚人，取得光輝魚鱗。',
      '回到輪迴之間向神官辦理升階；確認接受能力變動後再繼續。'
    ],['laran','nier','gold-fish','scale','reincarnation','ranks'],['novice','items'],{aliases:['轉職','轉生','冒險家','光輝魚鱗任務'],note:'升階的最低等級及現行版本的能力扣減幅度尚未確認。'}),
    D('map-west1','地下迷宮 B1 西側',1003,'b1-west','進入地下迷宮後的第一段；沿紅線前往 B2 西側。',[32,23],[39,14],['dojo','map-west2','quest-cross']),
    D('map-west2','地下迷宮 B2 西側',1001,'b2-west','去地底都市前的迷宮樓層。可沿圖中紅線前往地底都市。',[44,53],[127,103],['map-west1','map-b3']),
    D('map-b3','地下迷宮 B3 地底都市',1005,'b3','依克、席翁所在樓層，走過後由另一端上 B2 東側。',[135,252],[175,106],['map-west2','map-east2','ike','sion'],{aliases:['依克席翁','地下都市'],note:'華義早期稿將離開 B3 的位置記作 174,106，和攻略值相鄰。'}),
    D('map-east2','地下迷宮 B2 東側',1002,'b2-east','由地底都市返回後，穿過走廊去 B1 東側。',[19,108],[131,18],['map-b3','map-east1']),
    D('map-east1','地下迷宮 B1 東側',1004,'b1-east','四段紅線之間並非一條連續走廊；出迷宮後先可以去港口或洋館。',[74,16],null,['map-east2','north-exit','manor'],{
      status:'partial',note:'(42,16) 及 (29,31) 是舊攻略的出口／隱道讀數，實際觸發格未核對。紅線出口跟舊圖終點。'
    }),
    D('map-sea','海底隧道',499,'sea-tunnel','連接初始島與葛利尼亞；這條並非另一個叫「海底洞窟」的迷宮。',[25,14],[231,249],['manor','landfall','sealed-demon','quest-cross'],{
      aliases:['海底通路','海底通道','跨島隧道'],status:'partial',sources:['archive','novice','tunnel'],
      note:'備份中段有缺格。紅線按舊路線圖，並非用現存圖塊推算的最短路線。'
    }),
    P('dicks-shop','迪克的店','londinia',[165,183],'初始島七村之間的店舖；迪克相關任務由此處開始。',{
      aliases:['迪克','迪克之店'],sources:['wiki','official','title'],related:['quest-shop','quest-mine','quest-letter','mining-permit','barbaro-sword']
    }),
    P('mine','巴爾巴洛礦山','londinia',[284,123],'迪克採礦任務要去的地方；入場需要入山許可證。',{
      aliases:['巴魯巴羅礦山','巴爾巴羅礦山','巴羅巴爾礦坑'],status:'conflict',sources:['wind','wing','official'],
      variants:[{xy:[283,122],source:'wing'}],related:['quest-mine','mining-permit','ore']
    }),
    P('north-exit','地下迷宮北面地面出口','londinia',[215,103],'出地面後繼續向北，可以到赫普蘭葛村。',{
      aliases:['地下道出口','地下迷宮出口'],status:'conflict',sources:['wind','wing','novice'],
      variants:[{xy:[215,100],source:'wing'}],related:['map-east1','port','quest-cross']
    }),
    P('landfall','葛利尼亞海底通道出口','grenia',[529,1304],'海底隧道的大陸端地面位置，並非隧道內的 231,249。',{
      aliases:['大陸端出口','海底通道出口','海底通道'],sources:['wiki','novice','wing'],status:'conflict',
      variants:[{xy:[530,1304],source:'wing'}],related:['map-sea','laran','quest-cross']
    }),
    P('laran-pier','拉蘭海港入口','grenia',[670,1324],'拉蘭城的港口入口。城鎮中心座標另列。',{aliases:['海港的入口處','拉蘭港'],related:['laran','port','quest-cross']}),
    P('reincarnation','輪迴之間','grenia',null,'經拉蘭王宮後面的地道進入。升為冒險者要在此處尋找神官。',{
      aliases:['轉生之間','神官','輪回之間'],status:'partial',sources:['novice','items'],
      note:'暫時只有通往入口的文字描述，室內座標未收錄。',related:['laran','quest-adventurer','scale']
    }),
    P('nier','涅爾村','grenia',[1200,1134],'由拉蘭向東去的村落；尋找黃金魚人時可作地標。',{
      aliases:['涅爾','NARU'],sources:['novice','wind','wing'],status:'conflict',variants:[{xy:[1200,1135],source:'wing'}],related:['gold-fish','quest-adventurer']
    }),
    P('ike','依克城','between',[74,224],'B3 西面的地底都市部分。這組座標只屬於 1005.dat。',{
      aliases:['伊克','イーク','依克'],mapId:1005,sources:['wiki','wind','official'],related:['map-b3','paul-staff','rapier'],note:'華義舊文另列長老約在 (73,225)，不等於整個城的中心。'
    }),
    P('sion','席翁城','between',[203,29],'B3 東面的地底都市部分。並非地面城鎮。',{
      aliases:['席翁'],mapId:1005,related:['map-b3','map-east2']
    }),
    P('church','隆特尼亞教會','londinia',[322,127],'可向神父查詢遺失的靈魂；附近白天有鬼小僧。',{
      aliases:['教會','教堂'],sources:['wind','wing','beginner'],status:'conflict',variants:[{xy:[322,126],source:'wing'}],related:['souls','little-ghost']
    }),
    P('unexplored-dojo','未踏的道場','londinia',[170,163],'此處與冒險道場是兩個入口；舊攻略指在此練習時死亡規則不同。',{
      aliases:['未探索道場','未知道場','未踏道場'],sources:['wiki','wind','novice','wing'],status:'conflict',
      variants:[{xy:[170,162],source:'wing'}],related:['dojo','souls']
    }),
    P('serenia','賽雷尼亞村','londinia',[108,93],'初始島七村之一，有道具店及護士。',{related:['quest-shop']}),
    P('kanalon','卡那隆村','londinia',[43,201],'初始島七村之一，有道具店及護士。',{related:['quest-shop']}),
    P('firna','菲爾那村','londinia',[66,267],'初始島七村之一，有武器店及護士。',{
      aliases:['菲爾娜村','フィルナ'],related:['quest-shop','wood-staff','fruit-knife','cat-grass']
    }),
    P('rupoi','魯波伊村','londinia',[113,311],'初始島七村之一，有道具店及護士。',{
      aliases:['魯波依'],sources:['wiki','wind','wing'],status:'conflict',variants:[{xy:[133,311],source:'wing'}],related:['quest-shop']
    }),
    P('redrod','雷特羅德村','londinia',[167,248],'初始島七村之一，有武器店及護士。',{
      aliases:['レドロード'],related:['quest-shop','hunt-knife']
    }),
    P('kaiwei','卡威村','londinia',[275,273],'初始島七村之一，有道具店及護士。',{related:['quest-shop']}),
    P('pike','派克村','londinia',[353,208],'初始島七村之一，有武器店及護士。',{
      sources:['wiki','wind','wing'],status:'conflict',variants:[{xy:[253,208],source:'wing'}],
      note:'兩條舊資料記的東座標相差 100 格，不要混為同一個已驗證落點。',related:['quest-shop']
    }),
    P('sais','賽斯城','grenia',[386,876],'有武器、魔法、道具店及護士。',{
      aliases:['賽斯村','賽斯','サイス'],sources:['wiki','wind','wing'],status:'conflict',variants:[{xy:[386,875],source:'wing'}],related:['military-saber','pine-staff']
    }),
    P('vester','威斯塔村','grenia',[554,1017],'葛利尼亞中部的村落，設有武器店及護士。',{
      aliases:['威斯特','ウェスタ'],sources:['wind','wing'],status:'conflict',variants:[{xy:[555,1017],source:'wing'}]
    }),
    P('kelly','凱利村','grenia',[320,1391],'救出凱利的目的地；任務在拉蘭酒店接取。',{
      aliases:['凱黎村'],sources:['wind','wiki','wing'],status:'conflict',variants:[{xy:[320,1390],source:'wing'}],related:['quest-kelly','laran']
    }),
    Q('quest-shop','迪克的任務 1：開店許可','londinia','為迪克前往七個村莊取得開店審查章。',[
      '尋找迪克取得開店許可證。','去賽雷尼亞、卡那隆、菲爾那、魯波伊、雷特羅德、卡威及派克，尋找開店審查員蓋章。','返回迪克的店交回文件。'
    ],['dicks-shop','shop-permit','serenia','kanalon','firna','rupoi','redrod','kaiwei','pike','quest-mine'],['official','title','quests'],{facts:[['任務稱號','迪克的恩人']]}),
    Q('quest-mine','迪克的任務 2：採礦','londinia','完成開店任務後，可以幫迪克上山取礦。',[
      '向迪克取入山許可證。','去巴爾巴洛礦山，破壞原石取巴爾巴羅礦。','將礦石交回迪克的店。'
    ],['quest-shop','dicks-shop','mine','mining-permit','ore','barbaro-sword','quest-letter'],['official','title','items'],{facts:[['前置稱號','迪克的恩人'],['任務稱號','迪克的大恩人']]}),
    Q('quest-letter','迪克夫人的送信任務','between','將初始島的信送往拉蘭，再帶回覆帶回。',[
      '完成採礦任務後向迪克夫人取信。','到拉蘭交給妮娜，取得回信。','將妮娜的信帶回給迪克夫人。'
    ],['quest-mine','dicks-shop','laran','wife-letter','nina-letter'],['quests','title','items'],{facts:[['前置稱號','迪克的大恩人'],['任務稱號','迪克夫婦的救世主']]}),
    Q('quest-kelly','救出凱利','grenia','拉蘭酒店與凱利村之間的舊任務線索。',[
      '按舊資料由拉蘭酒店接任務。','目的地是凱利村。詳細條件及路線留待後續核對。'
    ],['laran','kelly'],['wind','title'],{status:'partial'}),
    I('shop-permit','開店許可證','londinia','任務道具','迪克開店任務用的文件。',[['取得','由迪克交給玩家']],[ 'dicks-shop','quest-shop' ],['items','official']),
    I('mining-permit','入山許可證','londinia','任務道具','用於進入巴爾巴洛礦山。',[['前置','先完成迪克的開店任務']],[ 'dicks-shop','quest-mine','mine' ],['items','title','wind']),
    I('ore','巴爾巴羅礦','londinia','任務道具','打破礦山內的原石取得，帶回交給迪克。',[],['mine','quest-mine','barbaro-sword'],['items','title'],{aliases:['巴爾巴洛礦','巴魯巴羅礦']}),
    I('wife-letter','迪克夫人的信','between','任務道具','由迪克夫人交出，交給拉蘭的妮娜。',[],['quest-letter','nina-letter','laran'],['items','quests']),
    I('nina-letter','妮娜的信','between','任務道具','將迪克夫人的信交給妮娜後取得的回信。',[],['quest-letter','wife-letter'],['items','quests']),
    I('sand-clock','砂時鐘','grenia','任務道具','舊道具表列為冒險者升為探險家的所需道具之一。',[],['reincarnation','ranks'],['items'],{aliases:['沙時鐘'],status:'partial',note:'完整取得條件及使用流程未核對。'}),
    I('life-gem','LIFE 魔石','general','魔石','生命系魔石；建立角色時選擇僧侶，或到大陸魔法店購買，均可取得。',[],['magic-gems','laran'],['gems'],{aliases:['生命魔石','LIFE']}),
    I('wood-staff','木杖','londinia','武器・杖','見習生用杖，可在菲爾那村的武器店購買。',[['攻擊','ATK +2'],['魔法力','MP +40'],['舊記價格','50 G']],['firna'],['staff']),
    I('cat-grass','貓尾草','londinia','武器・杖','可在菲爾那村購買。',[['攻擊','ATK +1'],['魔法力','MP +30'],['舊記價格','10 G']],['firna'],['staff']),
    I('pine-staff','松葉杖','grenia','武器・杖','見習生用杖；賽斯城販售。',[['攻擊','ATK +3'],['魔法力','MP +30'],['體力','HP +10'],['舊記價格','300 G']],['sais'],['staff']),
    I('cage-staff','檻之杖','londinia','武器・杖','可在商店購買，亦有機會由地下迷宮的蜘蛛掉落。',[['攻擊','ATK +3'],['魔法力','MP +45'],['舊記價格','75 G']],['port','map-b3'],['staff']),
    I('paul-staff','桐之杖','between','武器・杖','依克的商店販售。',[['攻擊','ATK +3'],['魔法力','MP +35'],['舊記價格','40 G']],['ike'],['staff']),
    I('fruit-knife','水果刀','londinia','武器・劍','菲爾那村販售。',[['攻擊','ATK +2'],['舊記價格','30 G']],['firna'],['sword']),
    I('hunt-knife','狩獵用刀','londinia','武器・劍','雷特羅德村販售。',[['攻擊','ATK +4'],['舊記價格','75 G']],['redrod'],['sword']),
    I('short-sword','短劍','londinia','武器・劍','鬼小僧掉落。',[['攻擊','ATK +5'],['販售','非賣品']],['little-ghost','church'],['sword']),
    I('small-blade','小太刀','londinia','武器・劍','可從冒險道場的寶箱取得。',[['攻擊','ATK +14'],['販售','非賣品']],['dojo','quest-dojo'],['sword']),
    I('barbaro-sword','巴爾巴洛劍','londinia','武器・劍','完成採礦任務後，可在迪克的店購買。',[['攻擊','ATK +19'],['舊記價格','600 G']],['dicks-shop','quest-mine','ore'],['sword']),
    I('rapier','西洋劍','between','武器・劍','依克販售。',[['攻擊','ATK +7'],['舊記價格','350 G']],['ike'],['sword']),
    I('military-saber','軍刀','grenia','武器・劍','賽斯城販售。',[['攻擊','ATK +22'],['舊記價格','750 G']],['sais'],['sword']),
    I('long-sword','長劍','grenia','武器・劍','拉蘭販售。',[['攻擊','ATK +32'],['舊記價格','1,000 G']],['laran'],['sword']),
    M('little-ghost','鬼小僧','londinia','日間在初始島教會附近出現。',[['已知掉落','短劍']],[ 'church','short-sword' ],['beginner','sword'],{aliases:['鬼小僧']}),
    M('sealed-demon','封印的惡魔','between','海底隧道內的怪物；通過隧道無須與之戰鬥。',[['位置','封印之間附近'],['精確座標','待核對']],[ 'map-sea','quest-cross' ],['novice','official','tunnel'],{aliases:['封印嘅惡魔'],status:'partial',note:'兩份舊文記錄的座標有分歧，附近亦有備份缺格，不畫假定刷新點。'}),
    S('ranks','角色階級','角色共有四個階級。完成指定任務才能升階，與提升角色等級不同。',[['階級','見習生 → 冒險者 → 探險家 → 勇者']],['quest-adventurer','scale','sand-clock'],['control','novice']),
    S('clairvoyance','千里眼','增加地圖視窗可顯示的資料。可見的目標類型隨技能等級提升而增加。',[['舊版最高','5 級'],['用途','由低至高分別顯示靈魂、金錢、物品、玩家、敵人']],['souls','map-west1'],['kimo','control']),
    S('souls','靈魂與死亡','靈魂是角色的生存資源；死亡規則因場景而異。',[['尋找靈魂','可先向教會神父查詢']],['church','dojo','unexplored-dojo','clairvoyance'],['kimo','control','novice']),
    S('creation','創造角色','建立角色時分配初始能力點數，並選擇技能。',[['初始點數','30 點'],['技能選擇','19 項之中選 3 項']],['ranks','clairvoyance','magic-gems'],['kimo']),
    S('magic-gems','魔石合成','魔法系統使用魔石組合；取得魔石後要按遊戲規則配搭。',[['一種入手例子','LIFE 魔石']],['life-gem','creation'],['gems','kimo']),
    S('movement','移動與控制','以滑鼠左鍵點選地面即可移動；按住 Shift 再點選可改變角色朝向。',[],['map-west1','map-sea','clairvoyance'],['control']),
  ];
  window.LS2={sources,types,regions,statuses,records};
})();
