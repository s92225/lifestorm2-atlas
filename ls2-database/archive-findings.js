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
   aliases:['語言魔法','言靈','保護我的精靈們啊','年輕時代的記憶','風之精靈啊請傾聽我的邀請','風之精靈啊請傾聽我的邀請吧','和精靈解約 ICE'],
   summary:'在遊戲對話欄輸入言靈，可返回記錄點、解除魔法石、查看角色統計或暫時提高抗性。',
   facts:[['風之精靈啊請傾聽我的邀請','返回上一次由長老記錄的地點。每隔現實時間 2 小時 30 分鐘可使用一次。'],['和精靈解約 ICE','永久解除指定的魔法石，不會退還道具。ICE 為石名範例，可替換為原版支援的 12 種石名之一。'],['年輕時代的記憶','顯示角色的發言次數、死亡次數及行走步數。'],['保護我的精靈們啊','火、冰、雷抗性各增加 10 個百分點，持續 60 秒。再次使用會刷新持續時間，效果不會疊加。']],
   editionNote:'上表採用玩家提供的版本資料。舊版記錄另有使用方括號及回城咒語以「邀請吧」結尾的寫法；回城間隔記為每日一次，未註明與現實時間的換算。另有記錄指保護言靈只顯示抗性。這些差異尚未經跨版本實測。',
   sources:['stone-tokyo','archive-words'],related:['magic-gems']}
 ];
 db.records=[...db.records,...records];
 for(const r of records)db.relations[r.id]=r.related;
})();
