# LifeStorm 2 樂園資料庫

靜態攻略圖鑑、互動地圖同轉場示意。入口係 `ls2-database/atlas-preview.html`。

呢個 GitHub repo 只存程式、資料模型、測試同操作說明，唔包含原攻略圖片、遊戲檔、Reader 備份、重建圖檔、NAS 網址／登入資料或部署記錄。程式入面保留圖檔相對路徑及公開來源連結；要完整預覽，需另行放返本機有權使用嘅素材去 `ls2-database/assets/` 同 `interactive-map/tiles/`，唔好將素材 commit 上 repo。

```powershell
python -m http.server 8766 --bind 127.0.0.1
```

本機開 [圖鑑預覽](http://127.0.0.1:8766/ls2-database/atlas-preview.html)。如果只部署到受信任內網，用 `deploy/package_site.py` 打包靜態檔，再用 `deploy/serve_lan.py` 提供內網網站；兩者唔包含憑證或實際 NAS 設定，唔會開啟 GitHub Pages。
