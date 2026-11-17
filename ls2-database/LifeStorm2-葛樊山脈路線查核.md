# LifeStorm 2｜葛樊山脈通道

[本機互動圖](atlas-preview.html#/maps/archive-govan-1) · [遊戲碼頭原圖](https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/map/lsmapm20.html) · [風之樂園座標](https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/002/002a.html) · [精靈聯盟座標](https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/map.html) · [Reader 備份](https://omega.idv.tw/kdb120/viewthread.php?page=2&threadid=3389)。

- **配到 9500.dat（100 × 200 格）。** 掃過 472 個備份檔，只有呢個圖幅同 641 × 335 原圖嘅長短邊相符。再比對山壁與空地嘅分布、中央圍欄、小屋同右側門；四個區域均通過配對測試。只靠圖幅唔足以認圖。
- **Reader 底圖有 2 段紅線，約佔原圖線長 31%。** 抽出原圖紅色主線，依舊圖箭嘴朝向；每段經三組對位檢查，再同無物件地面渲染比較。遇到物件、山壁遮擋或者三組對位未能共同確認嘅位置留白。唔將斷線當傳送，冇畫線直通兩端，亦未在現行遊戲實測。
- **攻略原圖保留原檔紅線**，唔疊新線。兩圖可撳已核對地標定位：古老小屋（東 52、南 71）、門（東 87、南 187）。用舊文字點位同畫面交叉比對，唔當成已驗證觸發格。

| 地面座標 | 風之樂園 | 精靈聯盟 |
| --- | --- | --- |
| 南口 | 東 1273、南 670 | 東 1273、南 670 |
| 北口 | 東 1376、南 568 | 東 1376、南 569 |

地面座標唔等於通道內嘅落點；冇足夠證據將圖上兩端綁定傳送方向或加入跨圖跳轉。

配對數據、原圖／DAT／Reader 圖雜湊及各段原圖投影見 `govan-map-data.js`。用 `scripts/build-govan-map.py <本機備份資料夾> --audit <查核輸出資料夾>` 可以重建對位和兩張對照圖。未發布。
