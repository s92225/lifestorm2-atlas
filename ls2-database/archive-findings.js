'use strict';
(() => {
 // Selected findings cross-checked separately from the magic-stone import.
 const db=window.LS2;
 const discussion='https://omega.idv.tw/kdb120/viewthread.php?threadid=4364';
 db.sources['archive-emblem']={name:'奧米加論壇｜轉移徽章舊攻略',note:'巴哈姆特討論區轉載，保留護送過程及傳送點',url:discussion+'&page=3&viewm=#post13039'};
 db.sources['archive-words']={name:'奧米加論壇｜言靈與作用',note:'遊戲基地討論轉載，當中對抗性效果有修正',url:discussion+'&page=2&viewm=#post13029'};
 const records=[
  {id:'transfer-emblem',title:'轉移之紋章',kind:'item',region:'between',tag:'任務道具',depth:'curated',status:'archive',
   aliases:['轉移徽章','轉移紋章','轉移文章','歐耳龍','賽雷特地下神殿'],
   summary:'用指定魔法陣在兩地傳送。取得方法：在賽雷特地下神殿護送歐耳龍‧瓦普到 B10。',
   steps:['到賽雷特地下神殿 B1 尋找歐耳龍‧瓦普；先到 (26, 92) 一帶上樓梯尋找他。','答應護送後經魔法陣下樓，由 B1 護送至 B10；請勿與護送對象相距太遠。','抵達 B10 魔法陣後留意地上的紋章；可用於啟動指定傳送陣。'],
   note:'(26, 92) 是舊帖導航點，並非 NPC 已確認座標。各傳送點與地圖編號配對待核。',
   facts:[['用途','指定魔法陣傳送'],['護送終點','賽雷特地下神殿 B10']],
   sources:['items','archive-emblem'],related:['laran','wind-grenia-777-553']},
  {id:'word-magic',title:'言靈魔法',kind:'system',region:'general',tag:'魔法',depth:'curated',status:'archive',
   aliases:['語言魔法','言靈','保護我的精靈們啊','年輕時代的記憶','風之精靈啊請傾聽我的邀請吧'],
   summary:'言靈不需魔石，以對話輸入指定字句即可發動。輸入時以方括號括住字句；部分言靈另有階級或使用次數限制。',
   facts:[['風之精靈','返回上一次與長老記錄的地點；每個遊戲日可使用一次。'],['保護精靈','顯示當前魔法抗性；不會提高抗性。'],['年輕時代','查看角色歷史統計，例如說話及死亡次數。']],
   sources:['stone-tokyo','archive-words'],related:['magic-gems']}
 ];
 db.records=[...db.records,...records];
 for(const r of records)db.relations[r.id]=r.related;
})();
