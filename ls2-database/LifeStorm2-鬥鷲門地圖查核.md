# LifeStorm 2｜鬥鷲門五層地圖查核

[本機互動地圖](atlas-preview.html#/maps/archive-underwater-1)。三張原圖涵蓋五層；共用畫面，但各層入口與出口不同。精靈聯盟[樓層原圖](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/map2.html)標明邊啲層共用，[文字攻略](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/task.html)分別提供行程中每層入、出坐標。兩者是同一舊站的圖、文對照，不當成兩個獨立來源。

| 本層 | 原圖／Reader DAT | 入（東、南） | 出（東、南） | 已確認的正向轉場 |
| --- | --- | --- | --- | --- |
| [B1 古老地下道](atlas-preview.html#/maps/archive-underwater-1) | 1（B1／B5 共用）／1515 | 8, 6 | 26, 43 | 原圖 **1**：B1 → B2 |
| [B2 海底洞窟](atlas-preview.html#/maps/archive-underwater-2) | 2（B2／B4 共用）／1516 | 39, 41 | 35, 6 | 原圖 **2**：B2 → B3 |
| [B3 海底通路最下層](atlas-preview.html#/maps/archive-underwater-3) | 3（B3 專用）／1517 | 26, 8 | 69, 8 | 原圖 **3**：B3 → B4 |
| [B4 海底洞窟](atlas-preview.html#/maps/archive-underwater-4) | 2（B2／B4 共用）／1516 | 71, 4 | 68, 39 | 原圖 **4**：B4 → B5 |
| [B5 古老地下道](atlas-preview.html#/maps/archive-underwater-5) | 1（B1／B5 共用）／1515 | 57, 31 | 77, 7 | 攻略指返回地面；確切抵達位置未確認，不設地面跳轉。 |

攻略記錄從葛利尼亞東 1121、南 1313 的老人地下道進入，須持有鬥龍證。攻略另列地面鬥鷲地點，不當作 B5 出口落點。入口掣只定位；「上一層」表示網站瀏覽功能，不代表遊戲可以逆行。

## Reader 地形與原圖如何配對

- 使用 [LS2Reader 20190629 備份](https://drive.google.com/file/d/1r1TPAoW-R1MnuBhGrzlEGUHjBNS1gNcn/view?usp=share_link)，離線讀取 `1515.dat`、`1516.dat`、`1517.dat`，沒有執行 Reader。三圖均為 100×50 格。
- 在原圖用同一投影 `u = 2(x+y)+2，v = 100+y−x` 抽樣，逐張比對並確認暗牆／淺地面、藍水／灰岩與紫色帶／灰地面。入、出兩點投影與原圖對應字樣相距不足 9 個原圖像素（文字位於格點旁，字樣中心並非已確認的觸發格）。四個轉場編號均在上一層出口與下一層入口配成一對。
- Reader 備份有地面資料分別佔 4,416、4,656、5,000 格，地面覆蓋率並非可通行率；低號物件素材有未解出實例。底圖空白不當可行，沒有用 DAT 推斷碰撞、傳送觸發或未記錄路線。
- 三張 JPG 保留原檔。WebP 地形是以備份圖塊重建，兩層分開切換；兩層的可選取標記都來自上面同一組攻略座標。所有 DAT、原圖及重建圖 SHA-256 與配對數字見 `griffin-map-data.js`，建置見 `scripts/build-griffin-maps.py`。

本機預覽，未作現行版本遊戲內實測，未發布。
