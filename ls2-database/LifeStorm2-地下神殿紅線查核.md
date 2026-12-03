# LifeStorm 2｜地下神殿 B1–B10 紅線對位

[本機互動預覽](atlas-preview.html#/maps/temple-b1) · [精靈聯盟十層原圖](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/map1.html) · [文字攻略出入口](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/task.html) · [Reader 備份討論](https://omega.idv.tw/kdb120/viewthread.php?threadid=3389&page=2)。

**十層共 42 段局部紅線。各層均未確認從入口到出口的完整 Reader 路線。** 原圖仍保留完整黃線；紅線只標示由隆特尼亞往賽雷特方向確認的路段，不代表現行遊戲實測通行。兩個圖層、原圖檔與重建圖檔均分開。

| 樓層 | Reader DAT | 可顯示片段 | 原圖主線可對位的比例 |
| --- | --- | ---: | ---: |
| [B1](atlas-preview.html#/maps/temple-b1) | 1300 | 4 | 21% |
| [B2](atlas-preview.html#/maps/temple-b2) | 1301 | 9 | 20% |
| [B3](atlas-preview.html#/maps/temple-b3) | 1302 | 5 | 23% |
| [B4](atlas-preview.html#/maps/temple-b4) | 1303 | 1 | 9% |
| [B5](atlas-preview.html#/maps/temple-b5) | 1304 | 3 | 22% |
| [B6](atlas-preview.html#/maps/temple-b6) | 1305 | 4 | 16% |
| [B7](atlas-preview.html#/maps/temple-b7) | 1306 | 5 | 12% |
| [B8](atlas-preview.html#/maps/temple-b8) | 1307 | 4 | 35% |
| [B9](atlas-preview.html#/maps/temple-b9) | 1308 | 3 | 15% |
| [B10](atlas-preview.html#/maps/temple-b10) | 1309 | 4 | 21% |

比率採原圖線長，並非已探索範圍或通行率。Reader 缺地面、附近有物件、地面受高牆遮擋、箭翼或太短的孤立線段，一律不畫。短斷點保留少量間距，以免在手機上看似相連；紅線斷開並非轉場符號。

**B1 出口有明顯出入**：原圖黃線末端投影約東 62／南 89；同站文字攻略所記的出口位於東 56／南 29。兩者分開呈現，不將任一處當成已實測觸發格。其他樓層亦沒有將線伸延到文字座標；「切換至 B…」僅為樓層瀏覽。

## 點樣核對

1. 確認舊圖、Reader WebP 與 DAT 的 SHA-256 與樓層紀錄相同。遮去原有黃線後，用備份中有地面與牆體的格配原圖；另保留 20% 的方格作對照，並測試移位後配對分數是否下降。
2. 取原圖最大連通的黃色主線，根據原圖箭頭與文字入口分辨方向；細小的編號或標記沒有接入路線。以同一方式投影至 Reader 底圖，逐段避開缺格、物件與畫面遮擋。
3. 逐點覆核輸出 SVG 線仍貼原圖線條與可辨認的地面。採用浮點取樣，不推斷遊戲碰撞。可重建的資料與不畫原因見 `temple-route-data.js`；建置程式見 `scripts/build-temple-routes.py`，可用 `--audit` 輸出圖像對照。

只作本機預覽，未發布。
