'use strict';
(() => {
 const path='#/changelog';
 // Add confirmed public releases here, newest first. The homepage reads from the same list.
 const releases=[
  {
   date:'2026-12-28', title:'修正時空城上樓時段與房間提示',
   summary:'一樓按 16 段、二樓按 12 段獨立顯示。選擇兩幅天色圖之間的時段，地圖會標出對應的上樓房間及座標。',
   entries:[
    ['一樓上二樓','#/maps/timecastle?floor=1&period=3','分開西北房（東 10、南 3）與南房（東 50、南 94）的日間時段。按下一段即可比較。'],
    ['二樓上三樓','#/maps/timecastle?floor=2&period=7','接回黃昏由南轉東、天亮前由北轉南的時段。綠框標示所選時段的房間，單一圖示遇到交界時以琥珀色虛線提示。交界的確切切換時間未確認。']
   ]
  },
  {
   date:'2026-12-07', title:'更正黑之島、黑之神殿和冰原小屋位置',
   summary:'移除錯放在葛利尼亞的兩個圖針。核對黑門觸發格及神殿來回落點，雪之占卜師之家入口仍未核實。',
   entries:[
    ['葛莉尼亞黑門','#/maps?region=grenia&mark=black-gate','黑門在 #1600 東 181／南 697；只標已知觸發格，不推定落點。'],
    ['黑之神殿入口','#/entry/wind-grenia-161-98','從黑之島 #402 東 267／南 70–72 進入南翼 B1 #9000，並列出回程。'],
    ['雪之占卜師之家','#/entry/snow-diviner-house','#1545 的名稱已核對；東 68／南 378 保留為舊版小屋記錄，不加傳送點。']
   ]
  },
  {
   date:'2026-12-07', title:'補上葛利尼亞缺失地面',
   summary:'保留原有底圖，只用現行遊戲核實過的地格補空白。探求之門只補地面，不加傳送入口。',
   entries:[
    ['葛利尼亞大地圖','#/maps?region=grenia','補入原圖空白區的地面；既有地標及傳送資料不變。'],
    ['探求之門地面局部圖','#/maps/place-wind-grenia-1364-187','東 1364／南 187 恢復顯示核實地面；不代表可通行或可以傳送。']
   ]
  },
  {
   date:'2026-12-06', title:'互動地圖新增時空城快捷入口',
   summary:'時空城樓層地圖放到工具列，與隆特尼亞及葛利尼亞並列，不用打開「更多地圖」。',
   entries:[
    ['互動地圖工具列','#/maps','在地區選擇旁直接點「時空城」，即可開啟一、二層的樓層圖與傳送指引。']
   ]
  },
  {
   date:'2026-12-05', title:'時空城新增三段傳送指引及房間變色',
   summary:'切換遊戲時段，1F、2F 的房間會即時變色；點選傳送點可查看落點或正確上樓時段。',
   entries:[
    ['一樓樓內傳送','#/maps/timecastle?floor=1&time=4&point=26%2C23','按當前時段用虛線箭頭標示傳送落點，並框出目的地房間。虛線不是步行路線。'],
    ['一樓上二樓、二樓上三樓','#/maps/timecastle?floor=2&time=10&point=30%2C56','綠色實線表示符合時段，琥珀色虛線表示時段交界，選中的房間若時段不符則顯示灰色點線。可查看及預覽傳送點的正確時段。']
   ]
  },
  {
   date:'2026-12-05', title:'時空城新增一、二層互動地圖',
   summary:'用左右箭頭切換遊戲時段，查四個地面入口、第一層傳送座標，以及兩層的房間傳送時段。',
   entries:[
    ['時空城互動地圖','#/maps/timecastle','可切換一、二層，查看舊底圖、實地紀錄，或把兩者疊合。'],
    ['遊戲時段與傳送點','#/maps/timecastle?floor=2','入口附截圖；傳送資料以四幅攻略圖為準。未確認去向的傳送點只標座標，不畫連線。']
   ]
  },
  {
   date:'2026-12-03', title:'更新二轉規劃器、三轉路線及玩家回報',
   summary:'二轉支援分開追蹤多個砂時鐘及規劃魔法之羽；三轉新增黑島、白島的逐層走法。另補充任務及掉寶資料。',
   entries:[
    ['二轉砂時鐘規劃器','#/entry/quest-explorer','以不同顏色及勾號區分已拜訪的導師，修正拉蘭王宮起點；目標技能的導師仍排在第 19 站。'],
    ['三轉黑島與白島路線','#/entry/quest-hero','分開列出入口、樓層座標、首領及交付步驟；舊版差異與未確認的門檻另列。'],
    ['魔石商店及掉落','#/catalogue/magic-stones?entry=metal-gem','補充魔女之館與艾卡神殿的商店入口回報，以及 METAL 魔石的地點線索。'],
    ['妮娜宅邸','#/entry/quest-letter','補上送信任務的宅邸座標。'],
    ['傳說之弓布爾斯迪爾','#/catalogue/equipment?family=bow&entry=weapon-bow-bursdeer-web','收錄網頁版能力及掉落回報，不與舊版武器合併；掉落率未確認。'],
    ['巨人之間','#/entry/quest-giant-chamber','收錄早期入場線索，網頁版是否適用仍待確認。']
   ]
  },
  {
   date:'2026-12-01', title:'更正槍類武器名稱：平靜之槍',
   summary:'裝備圖鑑及怪物掉寶改用「平靜之槍」，仍可用舊表名稱「多拉恩奇萊薩」搜尋裝備。',
   entries:[
    ['平靜之槍','#/catalogue/equipment?family=spear&entry=weapon-spear-0e6592c428','更新名稱；能力、附加效果及掉落記錄未變。']
   ]
  },
  {
   date:'2026-11-30', title:'裝備圖鑑新增魔法抗性篩選',
   summary:'按冰、火、雷等屬性查找裝備，查看玩家實測減傷及舊表記錄。',
   entries:[
    ['冰系魔法（玩家實測）','#/catalogue/equipment?resistance=ice-tested','列出可對應的冰傷減免裝備，並收錄冰原企鵝的 100% 減傷配裝實測。'],
    ['火系魔法（玩家實測）','#/catalogue/equipment?resistance=fire-tested','收錄 90% 火傷減免配裝。「炎杖」的全名待核對，不將數值套到個別武器。']
   ]
  },
  {
   date:'2026-11-30', title:'互動地圖新增即時 XY 座標',
   summary:'滑鼠移動或在手機上輕點地圖，左下角便會顯示 X（東）、Y（南）。',
   entries:[
    ['互動地圖','#/maps?region=grenia','葛利尼亞、隆特尼亞及地面局部圖均支援座標讀取。顯示值按地圖投影換算，僅供定位參考。']
   ]
  },
  {
   date:'2026-11-29', title:'更正二、三轉規則，補充網頁版掉寶',
   summary:'二轉將目標技能導師留到第 19 站；三轉後等級減半。另補上冰之弓與魔石的網頁版取得資料。',
   entries:[
    ['二轉砂時鐘任務','#/entry/quest-explorer','先拜訪其他 18 位導師，想學的第四項技能所對應的導師留到第 19 站。'],
    ['三轉角色變化','#/entry/quest-hero','三轉後等級減半；奇數等級的取整方式尚未確認。'],
    ['冰之弓','#/catalogue/equipment?family=bow&entry=weapon-bow-ice-web','新增冰原巨人掉落回報；確切地點與掉落率尚未確認。'],
    ['AIR 魔石','#/catalogue/magic-stones?entry=air-gem','補上網頁版 1005 號地圖的迷宮蜘蛛掉落紀錄；另補 ELECT、INTELI 與 METAL 的取得回報。']
   ]
  },
  {
   date:'2026-11-27', title:'新增魔石取得一覽',
   summary:'同一頁查看 13 種魔石的購買地點、掉落怪物、創角條件及通緝獎賞。',
   entries:[
    ['魔石取得一覽','#/catalogue/magic-stones','點開魔石可查看已收錄的地圖、掉落怪物與領賞地點。'],
    ['FORCE 魔石','#/catalogue/magic-stones?entry=force-gem','列出四塊石版；各石版位置及最終領取步驟仍未確認。']
   ]
  },
  {
   date:'2026-11-26', title:'更正杖類武器色階',
   summary:'探險者的 8 件杖改為紫色，勇者的 6 件杖改為藍色；冒險者的杖維持黃色。',
   entries:[
    ['紫色杖（8 件）','#/catalogue/equipment?family=staff&tier=purple','查看探險者的杖類武器。'],
    ['藍色杖（6 件）','#/catalogue/equipment?family=staff&tier=blue','查看勇者的杖類武器。']
   ]
  },
  {
   date:'2026-11-25', title:'六類武器補上取得方式與裝備備註',
   summary:'劍、弓、槍、斧、杖、爪共 275 筆舊版資料，補上掉落、購買、活動及裝備效果。',
   entries:[
    ['武器圖鑑','#/catalogue/equipment','物品頁列出取得方式、裝備限制、抗性、追加效果及稱號；舊表留白或有出入的資料會標明。'],
    ['怪物掉寶','#/catalogue/monsters','有明確怪物名稱的掉落，可由物品連到怪物，也可反查怪物會掉落哪些武器。']
   ]
  },
  {
   date:'2026-11-22', title:'新版首頁與網站更新紀錄',
   summary:'首頁各分類換上專屬圖示，一至三轉任務收在「任務攻略」下，可直接點入。',
   entries:[
    ['首頁分類','#/home','各分類及轉職任務換上專屬圖示。一轉、二轉、三轉列在「任務攻略」下方，不用展開選單。'],
    ['網站更新紀錄','','首頁顯示最近更新，頁尾可開啟完整紀錄。'],
    ['轉職等級計算機','#/tools/star-planner','從首頁或一、二、三轉任務頁直接進入，無需展開摺疊說明。'],
    ['技能星數','', '選擇技能後，直接點選目前和目標星數；可載入 54 級角色的示例配置。']
   ]
  },
  {
   date:'2026-11-21', title:'新增防具、怪物掉寶與訪客意見',
   summary:'可按防具類型篩選、以寶物名稱反查怪物，並標記頁面位置留言。',
   entries:[
    ['裝備與道具','#/catalogue/equipment','新增鎧服、盾、頭盔、靴、裝飾品及戒指資料。'],
    ['怪物與掉寶','#/catalogue/monsters','可用寶物名稱反查掉落來源；已核對的怪物圖片附有原圖連結。'],
    ['訪客意見','', '可使用右下角的「意見」標記頁面位置並留言。'],
    ['轉職試算','#/tools/star-planner','可固定一轉等級，並計算三轉後還需要練到幾級才能補足星數。']
   ]
  }
 ];
 const escape=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function render({preview=false}={}){
  const list=preview?releases.slice(0,2):releases;
  const heading=preview?`<header class="updates-heading"><h2 id="updates-title">網站更新紀錄</h2><a href="${path}">查看完整紀錄 <span aria-hidden="true">→</span></a></header>`:'';
  return `<section class="site-updates${preview?' is-preview':''}" aria-labelledby="${preview?'updates-title':'changelog-title'}">${heading}
   <ol class="updates-list">${list.map(({date,title,summary,entries})=>`
    <li class="update-release"><time datetime="${escape(date)}">${escape(date)}</time><div class="update-content">
     ${preview?`<h3>${escape(title)}</h3><p>${escape(summary)}</p>`:
     `<h2>${escape(title)}</h2><ul class="update-details">${entries.map(([name,href,description])=>`<li>${href?`<a href="${escape(href)}">${escape(name)} <span aria-hidden="true">→</span></a>`:`<strong>${escape(name)}</strong>`}<p>${escape(description)}</p></li>`).join('')}</ul>`}
    </div></li>`).join('')}</ol>
  </section>`;
 }
 window.LS2Changelog={path,render};
})();
