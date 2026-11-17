# LifeStorm 2｜地下神殿 B1–B10 紅線對位

[本機互動預覽](atlas-preview.html#/maps/temple-b1) · [精靈聯盟十層原圖](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/map1.html) · [文字攻略出入口](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/task.html) · [Reader 備份討論](https://omega.idv.tw/kdb120/viewthread.php?threadid=3389&page=2)。

**十層共 42 段局部紅線。未有一層可以當成由入口到出口嘅完整 Reader 路線。** 原圖仍睇到原有黃線；紅線係按隆特尼亞往賽雷特方向對位嘅舊線片段，唔代表現行遊戲實測通行。兩個圖層、原圖檔同重建圖檔均分開。

| 樓層 | Reader DAT | 可顯示片段 | 原圖主線約有幾多可疊 |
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

比率採原圖線長，唔係已探索範圍或通行率。Reader 缺地面、附近有物件、畫面俾高牆遮住、箭翼或太短嘅孤立線段，一律唔畫。過窄嘅斷位加少少留白，避免手機上睇起身駁埋；紅線斷開唔係轉場符號。

**B1 出口有明顯出入**：原圖黃線末端投影約東 62／南 89；同站文字攻略記出口係東 56／南 29。兩者分開呈現，唔將任一處當成已實測觸發格。其他樓層亦冇將線伸延到文字座標；「切去 B…」只係樓層瀏覽。

## 點樣核對

1. 確認舊圖、Reader WebP 同 DAT 嘅 SHA-256 與樓層紀錄相同。遮去原有黃線後，用備份中有地面同牆體嘅格配原圖；另留 20% 格做對照，並測試移位後配對有冇變差。
2. 取原圖最大連通嘅黃色主線，跟據原圖箭嘴同文字入口分辨方向；細小嘅編號或標記冇接入路線。以同一投影落去 Reader 底圖，逐段避開缺格、物件同畫面遮擋。
3. 逐點覆核輸出 SVG 線仍貼原圖筆跡同保留地板。浮點取樣，唔推斷遊戲碰撞。可重建嘅資料同不畫原因見 `temple-route-data.js`；建置程式見 `scripts/build-temple-routes.py`，可用 `--audit` 輸出圖像對照。

只作本機預覽，未發布。
