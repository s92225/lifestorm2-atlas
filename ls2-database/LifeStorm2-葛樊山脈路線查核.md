# LifeStorm 2｜葛樊山脈通道

[本機互動圖](atlas-preview.html#/maps/archive-govan-1) · [遊戲碼頭原圖](https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/map/lsmapm20.html) · [風之樂園座標](https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/002/002a.html) · [精靈聯盟座標](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/map.html) · [Reader 備份](https://omega.idv.tw/kdb120/viewthread.php?page=2&threadid=3389)。

- **配對至 9500.dat（100 × 200 格）。** 已檢查 472 個備份檔，只有這個圖幅與 641 × 335 原圖的長短邊相符。再比對山壁與空地的分布、中央圍欄、小屋與右側門；四個區域均通過配對測試。單憑圖幅不足以認圖。
- **Reader 底圖有 2 段紅線，約佔原圖線長 31%。** 抽出原圖紅色主線，依舊圖箭頭朝向；每段經三組對位檢查，再與無物件地面渲染比較。遇到物件、山壁遮擋或三組對位未能共同確認的位置留白。不將斷線當傳送，沒有畫線直通兩端，亦未在現行遊戲實測。
- **預設開啟攻略原圖。** 可開關的方向箭頭及粗線沿原圖同一條連續紅線的 429 個像素取樣點繪製，不延伸至未標示的地面出入口，也不投射至 Reader 底圖。兩個圖層均可選取已核對的地標定位：古老小屋（東 52、南 71）、門（東 87、南 187）。用舊文字點位與畫面交叉比對，不當成已驗證觸發格。

| 地面座標 | 風之樂園 | 精靈聯盟 |
| --- | --- | --- |
| 南口 | 東 1273、南 670 | 東 1273、南 670 |
| 北口 | 東 1376、南 568 | 東 1376、南 569 |

地面座標不等於通道內的落點；缺乏足夠證據將圖上兩端綁定傳送方向或加入跨圖跳轉。

配對數據、原圖／DAT／Reader 圖雜湊及各段原圖投影見 `govan-map-data.js`。用 `scripts/build-govan-map.py <本機備份資料夾> --audit <查核輸出資料夾>` 可以重建對位和兩張對照圖。未發布。
