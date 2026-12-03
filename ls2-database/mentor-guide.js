'use strict';
(() => {
 // Boxes locate printed callouts in Mickis's two plates, not tiles in the game.
 const plates={
  mainland:{label:'葛利尼亞大陸',file:'2up2.jpg',w:521,h:820,boxes:{
   fire:[103,32,162,47],heal:[285,75,157,32],wand:[329,160,170,48],
   merchant:[53,211,148,33],identify:[10,256,129,32],axe:[387,239,122,41],
   mage:[10,350,122,73],bow:[351,353,159,42],thunder:[311,402,122,41],
   chest:[171,481,148,39],ice:[10,506,112,48],flame:[306,699,115,40],
   dodge:[182,600,133,32],cleric:[395,591,114,38],ferry:[362,636,125,53],
   spear:[12,688,160,74],sight:[184,686,112,33]
  }},
  island:{label:'隆特尼亞・初始島',file:'2up1.jpg',w:454,h:442,boxes:{
   ferry:[213,34,173,48],mage:[8,196,181,50],sword:[272,202,174,48],monk:[35,337,167,46]
  }}
 };
 const mapNotes={
  maze:'大陸原圖指向初始島菲爾那村下方的塔；初始島原圖補充不能經這座塔傳回大陸。塔是辨認落點的地標，確切抵達格未確認。',
  mainland:'艾卡神殿、索尼爾城和奇特米村附近的洞口，有原圖標示的「互通」箭頭及編號；確切樓層或觸發格未確認。',
  island:'地下迷宮旁的「互通」是原圖標記；確切通路未確認。'
 };
 const stops={
  cleric:{skill:'僧侶',pic:'imunsu',place:'拉蘭城・大聖堂',coords:'東 790　南 1278',tip:'到王都大聖堂找伊・摩恩・斯，可順路拜訪租屋拍賣場的導師。'},
  flame:{skill:'對炎系魔法增強',pic:'rinrin',place:'拉蘭城・租屋拍賣場',coords:'東 658　南 1255',tip:'找鈴鈴（亦作玲玲）。去租屋拍賣場，不是王宮；原圖將此技能簡稱「炎強」。'},
  sight:{skill:'千里眼',pic:'firusu',place:'拉蘭城西面',coords:'東 359　南 1307',tip:'菲爾斯在城西，不在大聖堂或拍賣場內。'},
  chest:{skill:'百寶箱',pic:'nansinero',place:'威斯塔村',coords:'南 1007；東 530／531（記載有差異）',tip:'日間到村內找南希・涅羅。大陸原圖記東 531，另有攻略記東 530；原圖註明夜間休息（寫作「OK」）。',landmark:['威斯塔村',555,1017],variants:[['dock','東 531，南 1007。'],['kimo','東 530，南 1007。'],['wind','東 530，南 1007。']]},
  dodge:{skill:'閃避',pic:'irahutaba',place:'賽斯城・長老家附近',coords:'東 344　南 895',tip:'在賽斯城長老家附近找伊拉・夫塔巴。',landmark:['賽斯城',386,875]},
  spear:{skill:'槍術家',pic:'rirusaransa',place:'奇特米村（海賊村）外',coords:'東 125　南 1036',tip:'日間從賽斯城西面的山中小道（東 198、南 830）前往村外找利爾賽・拉薩。山中小道的座標不是導師位置；原圖記夜間休息（寫作「OK」）。',landmark:['奇特米村（海賊村）',114,1021]},
  bow:{skill:'弓術家',pic:'orebou',place:'釣魚人之屋',coords:'東 1045　南 1284',tip:'日間到釣魚人之屋找歐雷・波烏（亦作波鳥）。原圖稱「弓使」，註明夜間休息（寫作「OK」）。'},
  axe:{skill:'斧術家',pic:'azinbakku',place:'安迪貝村・密林一帶',coords:'東 1271　南 910',tip:'在安迪貝村密林一帶找吉貝克；原圖稱「斧使」。村落標點不是導師座標。',landmark:['安迪貝村',1250,883]},
  thunder:{skill:'對雷系魔法增強',pic:'reirai',place:'王都北・大迷路',coords:'入口：東 825　南 1105；室內站位有差異',time:'建議日間拜訪；夜間是否出現未確認',tip:'由大迷路入口入內找麗雷，入口座標不是導師站位。原圖稱「雷強」，記夜間休息（寫作「OK」），但另有舊表記載夜間可見。',extra:mapNotes.maze,variants:[['dock','攻略文字末點為東 824、南 1109；大陸原圖的東 825、南 1105 是地面入口參考。兩處均記夜間休息。'],['kimo','東 867，南 1110；日、夜兩欄都有。'],['wind','傳送次序結尾記東 824，南 1068。']]},
  merchant:{skill:'商人',pic:'kantaberi',place:'索尼爾城',coords:'東 831　南 533',tip:'前往城東，在外形似倉庫的房屋附近找凱達貝利。',landmark:['索尼爾城',755,538]},
  identify:{skill:'識別',pic:'erisea',place:'狄克村／索尼爾西北',coords:'東 684　南 407',tip:'沿索尼爾西北方向到狄克村找愛莉・莎菈。地名有不同寫法，導師座標相符。',landmark:['狄克村',686,416]},
  mage:{skill:'魔法師',pic:'rabendoru',place:'魔女之森 → 初始島小屋',coords:'小屋：東 129　南 55',time:'日間是魂魄；建議夜間拜訪',tip:'由大陸魔女之森傳送，無法從初始島步行前往小屋。大陸原圖（稱「魔法使」）記東 440、南 577 有隱形傳送點；另一攻略把同一座標記在回程，確切入口未確認。貝迪・多爾夜間現身；與日間的魂魄交談是否計入拜訪尚未確認。',variants:[['dock','東 440，南 577 記作隱形傳送點。'],['wind','同一讀數記在離開小屋、到魯伊涅村該段。不視作唯一入口。']]},
  ice:{skill:'對冰系魔法增強',pic:'sunohowaito',place:'冰原・斯溫蒂洞窟',coords:'大陸原圖：洞口東 169、南 836；B3 東 75、南 4',tip:'進洞後再去地下三樓找斯諾恩・懷特（原圖稱「冰強」）。其他舊表的洞口、樓層或站位有差異；不要把洞口當成導師位置。',variants:[['dock','洞口 (169,836)，B3 (75,4)。'],['kimo','三樓 (263,100)。'],['wind','洞口記 (169,636)，又列 B3 (75,4)；同段亦提四樓。']]},
  heal:{skill:'治療師',pic:'rakuyou',place:'南滅哈布・長老家對面',coords:'東 1276　南 328',tip:'依日夜表，日間到南村長老家對面找拉克尤恩；別去北村找吐火使。大陸原圖此框未標日夜。',landmark:['南滅哈布村',1284,334],variants:[['dock','與幻殺相同，記治療師為拉克尤恩。'],['wind','南村技能及位置相符，人名與北村吐火使對調。']]},
  fire:{skill:'吐火使',pic:'papihito',place:'北滅哈布村',coords:'東 1264　南 316',tip:'在北村找貝迪・巴比：白天是人形，夜間變成龍。南村是治療師。',landmark:['北滅哈布村',1256,293],variants:[['dock','與幻殺相同，記吐火使為貝迪・巴比。'],['wind','北村技能及位置相符，人名與南村治療師對調。']]},
  wand:{skill:'魔杖',pic:'dekuoru',place:'艾卡神殿・長老右邊房間',coords:'神殿地標：東 1045　南 572',tip:'從南沙漠的虛構之門（東 1142、南 566）進入神殿，再到長老右側房間找魔杖導師（原圖稱「杖使」）。虛構之門的座標不是導師位置。'},
  ferry:{skill:'巨大聲音',pic:'fottesimo',place:'拉蘭港 ↔ 初始島・船上',coords:'船上相遇，沒有固定陸地座標',tip:'乘拉蘭港往返初始島赫普蘭葛村的渡船，舊圖票價為 500 G。登船後須與福特希摩交談才計入拜訪次數。',landmark:['赫普蘭葛村',242,69]},
  monk:{skill:'武鬥家',pic:'gensou',place:'初始島・魯波依村',coords:'初始島原圖：東 133、南 311；其他讀數有差異',tip:'日間在魯波依村內找嚴爪。初始島原圖記夜間休息（寫作「OK」）；三份攻略記錄的站位不同，不要只守住一格。',variants:[['dock','東 133，南 311。'],['kimo','東 122，南 315。'],['wind','東 123，南 311。']]},
  sword:{skill:'劍術家',pic:'sodomasuta',place:'初始島・地下都市 B3 酒館',coords:'地下都市 B3：東 149　南 115',tip:'從初始島的地下迷宮入口（東 186、南 166）進去，下到 B3 酒館找「劍王之王」。地圖箭頭指的是地面入口，不是導師。',link:['#/maps/b3','查看地下都市 B3 樓層圖']}
 };
 // Excursions use documented gateways, not distances between mentor labels.
 const regions={
  city:['拉蘭城內','home',[['cleric','flame']]],
  east:['釣魚人之屋、密林與大迷路','cave',[['bow'],['axe'],['thunder']]],
  island:['航程與初始島','map',[['monk','sword','ferry']]],
  west:['王都以西至威斯塔','pin',[['sight'],['dodge','spear'],['chest']]],
  port:['索尼爾城與狄克村','map',[['merchant','identify']]],
  forest:['魔女之森與冰原','wand',[['mage','ice']]],
  desert:['滅哈布與艾卡神殿','gem',[['fire','heal'],['wand']]]
 };
 const north=['port','forest','desert'];
 // Keep the whole northern trip together. End it at the branch needed for skill 19.
 const circuits={
  city:['east','island','west',...north,'city'],
  east:['city','island',...north,'west','east'],
  west:['city','east','island',...north,'west'],
  island:['city','west',...north,'east','island'],
  port:['city','east','island','west','forest','desert','port'],
  forest:['city','east','island','west','port','desert','forest'],
  desert:['city','east','island','west',...north]
 };
 const last=(xs,p)=>[...xs.filter(x=>!p(x)),...xs.filter(p)];
 function itinerary(goal,arrival='day'){
  const region=Object.keys(regions).find(k=>regions[k][2].flat().includes(goal));
  return circuits[region].map(k=>{
   const [label,,visits]=regions[k];
   if(k==='west'&&goal==='sight')return [label,['chest','spear','dodge','sight'],k];
   if(k==='east'&&goal==='bow')return [label,['thunder','axe','bow'],k];
   if(k==='island'){
    const ashore=arrival==='night'?['sword','monk']:['monk','sword'];
    const ids=ashore.includes(goal)?['ferry',...last(ashore,id=>id===goal)]:[...ashore,'ferry'];
    return [label,ids,k];
   }
   return [label,last(visits,v=>v.includes(goal)).flatMap(v=>last(v,id=>id===goal)),k];
  });
 }
 function legNote(k,goal,arrival,legs,actions=[]){
  const groups=legs.map(([, ,key])=>key),prior=groups[groups.indexOf(k)-1];
  const target=groups.at(-1)===k, eastThenIsland=prior==='east'&&legs.find(([, ,key])=>key==='east')[1].at(-1)==='thunder';
  const incoming=actions.some(action=>action.to===k),outgoing=actions.some(action=>action.from===k);
  switch(k){
   case 'city': return target?(incoming?'以魔法之羽回拉蘭後，':'出發前先領取砂時鐘。完成北部行程後，經索尼爾返回拉蘭，')+'最後一併拜訪大聖堂及拍賣場的導師。':'領取砂時鐘後，先在拉蘭城內拜訪大聖堂及拍賣場的兩位導師，避免折返。';
   case 'east': return (prior==='desert'&&!incoming?'沙漠港乘船返回索尼爾，再轉王都航線。':'')+(goal==='bow'?'弓術家作為最後一站：先在日間完成大迷路，再前往密林，最後在日間前往釣魚人之屋。':goal==='thunder'?'麗雷作為最後一站：先在日間拜訪弓術家，再前往密林；請預留日間進入大迷路。':'弓術家只限日間；請安排在日間進入大迷路拜訪麗雷。')+'麗雷是否在夜間出現尚未確認。';
   case 'island': {
    const toIsland=['monk','sword'].includes(goal);
    const timing=goal==='monk'?'先去 B3 酒館，留到日間拜訪嚴爪。':goal==='sword'?(arrival==='night'?'若在夜間抵達，請待天亮後拜訪嚴爪，最後才到 B3 酒館與劍術家交談。':'日間拜訪嚴爪，再前往 B3 酒館作為最後一站。'):arrival==='night'?'夜間抵達時先前往 B3 酒館，日間返回村內見嚴爪。':'日間抵達時先前往魯波依村見嚴爪，B3 酒館日夜都可以去。';
    if(outgoing)return '由拉蘭港搭船上島，去程先與福特希摩交談。'+timing+'兩位島上導師都拜訪後才使用魔法之羽。';
    return (toIsland?'去程須乘搭拉蘭港渡船，在船上先與福特希摩交談。':(eastThenIsland?'上島可選擇拉蘭港渡船，或在完成大迷路後使用單向傳送（抵達位置未確認）。':'由拉蘭港乘船上島。'))+timing+(toIsland?'':goal==='ferry'?'去程不要與船員交談；回程上船後，確認已拜訪十八位導師才交談。':'回程乘船返回拉蘭，在船上見福特希摩。');
   }
   case 'west':return (prior==='desert'&&!incoming?'沙漠港乘船返回索尼爾。':'')+(goal==='sight'?'最後才前往王都西面見千里眼。':prior==='desert'&&!incoming?'轉船返回王都，先見城西的千里眼導師。':'千里眼在城西，不在王宮。')+'去海賊村要經賽斯西面山中小道，可將兩位導師安排在同一程。槍術家和威斯塔的百寶箱導師均須於日間拜訪。';
   case 'port':return target?(incoming?'以魔法之羽抵達索尼爾後，':'由沙漠港返回索尼爾，')+'留城內商人及西北面的識別導師作為最後一段行程。':'可在索尼爾轉船，並在同一程拜訪商人和狄克村的識別導師。'+(incoming?'':'王都可乘船到索尼爾；由威斯塔亦有湖洞通往北面，洞內未核的路線不視作捷徑。');
   case 'forest':return (prior==='desert'&&!incoming?'先由沙漠港乘船返回索尼爾。':'')+(goal==='mage'?'先經魯伊涅地下道去冰原拜訪冰系魔法導師，再返回大陸魔女之森。最後由森林傳送入小屋，建議夜間拜訪魔法師。':'建議夜間由大陸魔女之森入小屋；回程由房內上方門到魯伊涅，再經地下道去冰原。無須為小屋另外乘船。');
   case 'desert':return (prior==='forest'&&!incoming?'由冰原經魯伊涅地下道返回北大陸，再去索尼爾乘船入沙漠。':'由索尼爾乘船前往沙漠港。')+(['heal','fire'].includes(goal)?'先經虛構之門去艾卡神殿，再連訪南、北滅哈布；':'由北村到南村連訪兩位，再經虛構之門去神殿；')+'南村治療師只在日間，北村吐火使夜間是龍形。';
  }
 }
 const start={id:'sand-clock-start',label:'砂時鐘起點',place:'拉蘭城・王宮內',xy:[782,1233],kind:'approximate',coordinateLabel:'王宮地標（約）',note:'請在王宮內向二轉神官領取砂時鐘，並非在一轉的王宮後方地下室。原圖稱這位神官為「深宮怨男」，並稱家傳的砂時鐘為「計時沙」。地圖按玩家標記定位王宮；神官的室內座標尚未確認。'};
 window.LS2MentorGuide={plates,stops,itinerary,legNote,regions,start,mapNotes};
})();
