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
   summary:'用指定魔法陣喺兩地傳送。天魂道具表同論壇舊攻略都記錄：要喺賽雷特地下神殿護送歐耳龍‧瓦普到 B10。',
   steps:['到賽雷特地下神殿 B1 搵歐耳龍‧瓦普；舊帖示意先行到 (26, 92) 一帶上樓梯搵佢。','答應護送後先返去經魔法陣落樓，帶佢由 B1 落到 B10；舊帖提醒唔好同佢拉開太遠。','B10 到達魔法陣後留意地上嘅紋章；天魂確認用途係啟用指定傳送陣。'],
   note:'(26, 92) 係舊帖導航點，唔係 NPC 已確認座標。各傳送點同地圖編號配對待核。',
   facts:[['用途','指定魔法陣傳送'],['護送終點','賽雷特地下神殿 B10']],
   sources:['items','archive-emblem'],related:['laran','wind-grenia-777-553']},
  {id:'word-magic',title:'言靈魔法',kind:'system',region:'general',tag:'魔法',depth:'curated',status:'archive',
   aliases:['語言魔法','言靈','保護我的精靈們啊','年輕時代的記憶','風之精靈啊請傾聽我的邀請吧'],
   summary:'舊攻略記載，用對話輸入指定字句發動，唔係用魔石合成。卡哇伊樂園記錄用方括號包住字句，部分受階級或次數限制。',
   facts:[['風之精靈','返回上一次同長老記錄嘅地點；舊帖記為遊戲內一日一次。'],['保護精靈','顯示當前魔法抗性；論壇當中有人更正，唔係臨時增加抗性。'],['年輕時代','查看角色歷史統計，例如說話及死亡次數。']],
   sources:['stone-tokyo','archive-words'],related:['magic-gems']}
 ];
 db.records=[...db.records,...records];
 for(const r of records)db.relations[r.id]=r.related;
})();
