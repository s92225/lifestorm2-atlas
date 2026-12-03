'use strict';
(() => {
 const url='https://omega.idv.tw/gif/LIFESTORM2/';
 const {mapNotes}=window.LS2MentorGuide;
 const sources={
  dock:['遊戲碼頭・二轉',url+'ls2-mickis/lsdata/lsturning1.html'],
  wind:['風之樂園・十九人技',url+'lifestorm2.tw.to/003/003c-2.html'],
  coords:['風之樂園・各村座標',url+'lifestorm2.tw.to/002/002a.html'],
  wing:['樂園座標情報',url+'ls2_wingchord/map.html'],
  kimo:['幻殺傭兵團・轉職',url+'ls22kimo/no9.htm']
 };
 // A node without XY is an attested destination, not a mappable tile.
 const point=(label,xy,region='mainland',kind='reference')=>({label,xy,region,kind});
 const routes={
  ruine:{type:'傳送',dir:'→',name:'魔法陣 → 魯伊涅村',nodes:[point('魯伊涅傳送陣',[585,498]),point('魯伊涅村',null)],entry:'踩入東 585、南 498 的魔法陣，可返回魯伊涅村；去冰原可再接村西地下道。村內的確切抵達位置未確認。此陣不通往魔法師小屋。',refs:['wing','coords']},
  hut:{type:'傳送',dir:'→',name:'魔女之森 → 魔法師小屋',nodes:[point('森林傳送位置記錄',[440,577],'mainland','disputed'),point('魔法師小屋',[129,55],'island')],entry:'由大陸森林入小屋，無法由初始島步行前往。東 440、南 577 究竟是去程入口還是回程位置，尚未確認。菱形只指有爭議的讀數；小屋座標為地標。回程從房間上方的門可抵達魯伊涅村。',note:'遊戲碼頭將 (440,577) 列為去程入口；風之樂園則在離開小屋後才列出此座標。',refs:['dock','wind']},
  maze:{type:'有條件傳送',dir:'→',name:'解開大迷路 → 初始島',nodes:[point('大迷路入口',[825,1105]),point('菲爾那村下方的塔（原圖地標）',null,'island')],entry:'完成大迷路後可單向傳送至初始島，省去一程渡船。標記只代表迷宮的地面入口，並非傳送格。島上的抵達格及船期未確認；福特希摩仍須在拉蘭渡船上拜訪。',note:mapNotes.maze,refs:['dock','wind','coords']},
  temple:{type:'通道',dir:'→',name:'虛構之門 → 艾卡神殿',nodes:[point('虛構之門',[1142,566]),point('艾卡神殿',[1045,572])],entry:'去南沙漠虛構之門入神殿，再尋找長老右邊房間。第二個標記是神殿地標，並非傳送抵達位置。目前只能確認通往神殿的方向，能否原路返回尚未確認。',refs:['dock','wing']},
  snow:{type:'地下道',dir:'↔',name:'魯伊涅地下道 ↔ 冰原',nodes:[point('魯伊涅地下道東口',[374,444]),point('地下道西口・冰原側',[354,443])],entry:'魔女小屋返回魯伊涅後，可由東口通往冰原；反方向由西口返回村內。此段須步行穿過地下道，並非傳送。東、西兩端入口的精確位置未確認。',note:'地圖採用風之樂園的座標；另一份座標表記東口 (373,444)、西口 (354,444)。',refs:['coords','wing','wind']},
  ferry:{type:'渡船',dir:'↔',name:'拉蘭港 ↔ 初始之島',nodes:[point('拉蘭港・初始之島碼頭',[670,1324]),point('赫普蘭葛港村',[242,69],'island')],entry:'從拉蘭港左下方的碼頭出發，前往初始之島。島上一側沿用舊攻略的赫普蘭葛港村地標，並非實際下船格。舊版票價為 500 G。只有登船並與船員交談才計入拜訪次數。船期及航行時間未確認。',refs:['dock','coords','wing']},
  capital:{type:'渡船',dir:'↔',name:'拉蘭港 ↔ 索利爾',aliases:'索尼爾',nodes:[point('拉蘭港・索利爾碼頭',[726,1327],'mainland','approximate'),point('索利爾・王都航線',[801,403])],entry:'從拉蘭港右上方的碼頭出發，前往索利爾（舊攻略作「索尼爾」）。圖針按截圖定位至碼頭，未確認實際登船格。舊攻略記載回程由索利爾港（東 801、南 403）出發。此航線並非沙漠航線，船上亦無法拜訪福特希摩。',refs:['kimo','coords']},
  desert:{type:'渡船',dir:'↔',name:'索利爾 ↔ 沙漠港',aliases:'索尼爾',nodes:[point('索利爾・沙漠航線',[808,414]),point('卡達爾雅那港',[1155,169])],entry:'索利爾乘船去北滅哈布一帶的沙漠；沙漠側卡達爾雅那港有船返回索利爾。下船後才去村，並非直接傳送到治療師。船期及票價未確認。',refs:['wind','coords','wing']}
 };
 const byStop={mage:'hut',ice:'snow',ferry:'ferry',sword:'ferry',monk:'ferry',thunder:'maze',heal:'desert',fire:'desert',wand:'temple',merchant:'desert',identify:'capital',cleric:'capital',flame:'capital'};
 window.LS2MentorTransit={routes,sources,byStop};
})();
