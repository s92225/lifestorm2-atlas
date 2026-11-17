"""Build the local read-only map album from reviewed files in dungeon-audit.

Usage: python scripts/build-dungeon-archive.py PATH_TO_DUNGEON_AUDIT
The cache's audit.json records the source URL, page, dimensions and SHA-256.
Images are copied byte-for-byte; other cache content is not shipped.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

M = 'https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/map/'
W = 'https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/003/'
E = 'https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/'
T = 'markers'
P = 'plan'
R = 'route'

# Evidence is read from the original marks and the page's captions, not pixels
# interpreted as collision blocks. Array order is a gallery, not a walk order.
GROUPS = [
 ('govan', '葛樊山脈通道', M+'lsmapm20.html', '原圖有一段行走線；兩端世界入口及相連樓層未配對。', [('govan.jpg','通道原圖',R)]),
 ('black-temple', '黑之神殿', M+'lsmapm18.html', '原頁只標「?樓」；唔以檔名推定係 B7，其他樓層未核到原圖。', [('kurob7d.jpg','未標樓層',R)]),
 ('black-tower', '黑之塔', M+'lsmapm19.html', '原圖有紅線；原頁未標樓層，唔當整座塔都已收錄。', [('nanasib1.jpg','未標樓層',R)]),
 ('lake', '湖的洞窟', M+'lsmapm8-1.html', '遊戲碼頭保留兩側 B1；風之樂園補到 B3。B2／B4 舊圖未取得，LS2Reader 備份亦未能確認圖號。', [('mizuumi_1s.gif','B1 · 威斯塔村方向',T),('mizuumi_1n.gif','B1 · 索尼爾城方向',T),('wind-mizuumi_3.gif','B3',T)]),
 ('underwater', '鬥鷲門／海底洞窟', E+'map2.html', '原攻略將第一／五層及第二／四層各用同一張圖。保留原有編號；與初島通往大陸嘅海底隧道係兩個地方。', [('map2-1.jpg','第一／五層 · 古老地下道',T),('map2-2.jpg','第二／四層 · 海底洞窟',T),('map2-3.jpg','第三層 · 海底通路',T)]),
 ('limestone', '鐘乳洞', M+'lsmapm11.html', '有地形同原圖地標，未有可照行嘅全程線。舊地面入口記為東 592、南 346。', [('syounyuudou.gif','洞內原圖',T)]),
 ('farumirazi', '法爾拉修洞窟', M+'lsmapm17.html', '風之樂園寫作「法魯拉夏洞窟」；兩站留下相同場景 B1，地上層未取得。', [('farumirazib1f.jpg','地下 B1',P)]),
 ('ice', '冰的碉堡／冰之洞窟', M+'lsmapm15-1.html', '遊戲碼頭保留地上 1 樓；風之樂園保留洞窟 B4。中間樓層未有完整圖。', [('kori_t1.gif','冰的碉堡 · 1 樓',T),('wind-kori_d4.gif','冰之洞窟 · B4',P)]),
 ('excavated', '挖掘的地下道', M+'lsmapm7.html', '有 B1 同古老神殿交接處 B2；古老神殿本身 B1 暫未有圖。', [('horikake.gif','地下道 B1',T),('horikake2.gif','神殿交接處 B2',T)]),
 ('ruine', '魯伊涅地下道', M+'lsmapm14-1.html', 'B1 有魯伊涅村及冰原兩側圖，B2／B3 未取得。文字攻略另提示出入口可能被冰牆遮住，唔等於已有行走線。', [('rui_ne_a.gif','B1 · 魯伊涅村方向',T),('rui_ne_w.gif','B1 · 冰原方向',T)]),
 ('ideira', '伊迪拉坑道', M+'lsmapm9.html', '原目錄有坑道之間接駁圖，但部分節點只有名稱，唔係地形圖。以下分區屬舊圖編號，唔當成遊玩順序。', [
  ('i11a.gif','第一坑道 B1(A)',T),('i12a.gif','第一坑道 B2(A)',T),('i12b.gif','第一坑道 B2(B)',T),('i22b.gif','第二坑道 B2(B)',T),
  ('i4w.gif','第四坑道西口',T),('i4.gif','第四坑道',T),('i51b.gif','第五坑道 B1(B)',T),('i82.gif','第八坑道 B2',T)]),
 ('akka', '艾卡神殿', M+'lsmapm9.html', '又寫作阿卡神殿；同伊迪拉坑道共用舊站接駁圖。未有圖嘅房間唔補畫。', [('a_sinen.gif','思念之間',T),('a_gisin.gif','疑心之間',T),('a_kyouki.gif','狂氣之間',T),('a_fuyuu.gif','浮遊之間',T)]),
 ('jungle', '密林遺跡', M+'lsmapm2-1.html', '可核對五張地面一樓分區；未配對其他樓層或全部世界落點。', [(f'f1{x.lower()}.gif',f'1 樓 · {x} 區',T) for x in 'ABCDE']),
 ('ancient', '古代遺跡', M+'lsmapm12-1.html', '遊戲碼頭 B1、B8 同風之樂園 B6、B7 互補；其餘層暫未有詳圖。', [('b1.gif','B1',T),('wind-b6.gif','B6',P),('wind-b7.gif','B7',T),('b8.gif','B8',P)]),
 ('hedge', '柵欄迷宮', M+'lsmapm24.html', '此圖嘅舊頁名稱係柵欄迷宮，未核實同風之樂園「大迷宮」落點係咪同一個。', [('mapm1.jpg','柵欄迷宮原圖',P)]),
 ('sigen-villa', '希肯的別墅', M+'lsmapm4.html', '原站列地上、地下 1–9 層、地下 10 層；只有兩張圖可讀，中間層唔以其他圖代替。', [('sigen_a.gif','地上 1 樓（細圖）',T),('sigen_c.gif','地下 B10',T)]),
 ('sigen-second', '希肯的挑戰書 2', M+'lsmapm5.html', '只核到 B9 圖；唔等於第一個挑戰嘅 B10。', [('sigen2_d.gif','地下 B9',T)]),
 ('white-volcano', '白之島火山', M+'lsmapm23.html', '原頁圖只標「?樓」；白之島地下道同白之塔另算，唔用火山圖補。', [('kazan3.jpg','未標樓層',T)]),
 ('gate', '探索之門', E+'map3.html', '原攻略保留各試煉房間同點位。按來源圖順序陳列，唔指示要逐張順序行。', [(f'map3-{i:02d}.'+('gif' if i==21 else 'jpg'), n,T) for i,n in enumerate(('探索之門','勇者的勝鬨','黃金的左手','往黃泉的呼喚','奇蹟的小孩','獨眼的黑龍','少女的晚年','警鐘響起','自由與放任','冤罪之男','彼岸之星','界限與妥協','胎兒之夢','威脅','異存的擁有者','屍鬼','愛的肩膀','瞳之奧','巡禮之旅','歸巢的本能','沙漠占卜師所在處'),1)]),
 ('deception', '欺騙神殿', E+'map4.html', '原圖保留地形和個別標記；未確認圖上色線、通道或標記係咪可連成完整步行線。', [(f'map4-{i}.gif',f'B{i}',P if i<3 else T) for i in range(1,4)]+[('map4-4.gif','術者沙蒙所在處（細圖）',P)]),
 ('pirate', '海賊船', E+'map5.html', '保留原圖字母位置；字母唔等於直線行走指示。', [(f'map5-{i}.gif',f'B{i}',T) for i in range(1,4)]),
 ('old-house', '尼斯島古老小屋', E+'map6.html', '攻略記有時間條件、開關同傳送；按舊頁排列原圖，唔代表傳送點任何時刻都可以用。', [(f'map6-{i}.gif',label,T) for i,label in zip((2,3,4,5,6,7,1,8),('地上 1 樓','地上 2 樓','地上 3 樓（細圖）','地上 4 樓（細圖）','地下室','房子地下洞窟','地下大洞窟','地獄之間'))]),
]

# Negative evidence is scoped to the old sources actually checked.
MISSING = [
 ('冒險道場室內','有道場攻略同前置；舊圖未取得，LS2Reader 備份亦未確認室內圖號。已收錄嘅地下迷宮 B1 西側唔係道場室內。',[M+'lsmapm1.html',W+'003a-0.html']),
 ('未踏道場／新手道場','風之樂園仍有練功文字，但原圖欄冇圖。',[W+'003a-3.html']),
 ('巴魯巴洛礦山','遊戲碼頭只剩 1、2 樓名；風之樂園有採礦任務，冇室內圖。',[M+'lsmapm10.html',W+'003a.html']),
 ('海岸洞窟','兩站只見洞名／樓層；舊座標表另稱入口已崩塌，唔代表現行版本。',[M+'lsmapm3.html',W+'003b-6.html']),
 ('梅洛／梅洛烏洞窟','兩站樓層目錄存留，未找到 B1–B3 圖；舊座標表有崩塌記載。',[M+'lsmapm25-1.html',W+'003b-7.html']),
 ('斯溫蒂／史文迪洞窟','兩站仍有樓層文字及其餘攻略提及，未取得可讀層圖。',[M+'lsmapm16-1.html',W+'003b-16.html']),
 ('阿魯達那王陵墓','兩站樓層頁仍有題名，圖像缺失；舊座標表稱入口崩塌。',[M+'lsmapm6-1.html',W+'003b-8.html']),
 ('白之島地下道','遊戲碼頭只剩樓層名；深藍之魂有文字路線，未核到內部圖。',[M+'lsmapm21.html','https://omega.idv.tw/gif/LIFESTORM2/ls2_soul/explorer.htm']),
 ('白之塔','只見樓層題名同怪物／物品記錄；未核到可讀層圖。',[M+'lsmapm22.html']),
 ('盜賊的據地','1 樓、2 樓及房間仍有題名但冇圖。',[M+'lsmapm31.html']),
 ('迷樣洞窟','有舊座標記錄，未核到內部圖；未假定同其他洞窟同名。',[E+'map.html']),
 ('大迷宮','風之樂園原頁話有圖，但現存頁冇圖；未認定就係柵欄迷宮。',[W+'003b-1.html',M+'lsmapm24.html']),
 ('古老的神殿本體','目前只核到與挖掘的地下道相接嘅 B2；神殿 B1 標題留存。',[M+'lsmapm7.html',W+'003b-14.html']),
 ('兩個未具名地下道落點／矮人山寨','舊座標表記有落點；未核實與已收錄地下道係咪同一位置，冇直接連線。',[W.replace('/003/','/002/')+'002a.html']),
]

SITE = Path(__file__).resolve().parents[1]
cache = Path(sys.argv[1])
audit = json.loads((cache/'audit.json').read_text(encoding='utf8'))
files = {a['file']: a for a in audit['images'] if a['status']=='valid'}
out = SITE/'assets'/'dungeon-archive'
out.mkdir(parents=True, exist_ok=True)
groups = []
used = set()
for key, name, source, note, frames in GROUPS:
    maps = []
    for number, (file, label, marks) in enumerate(frames, 1):
        assert file not in used and re.fullmatch(r'[a-z0-9_.-]+',file), file
        used.add(file)
        a = files[file]
        b = (cache/file).read_bytes()
        assert hashlib.sha256(b).hexdigest()==a['sha256'], file
        dst = out/file
        if not dst.exists() or dst.read_bytes()!=b:
            dst.write_bytes(b)
        maps.append(dict(key=f'archive-{key}-{number}',label=label,marks=marks,
                         src='assets/dungeon-archive/'+file,width=a['width'],height=a['height'],
                         url=a['url'],page=a['page'],sha256=a['sha256']))
    groups.append(dict(key=key,name=name,source=source,note=note,maps=maps))
catalogue = dict(groups=groups,missing=[dict(name=n,note=t,sources=s) for n,t,s in MISSING])
(SITE/'dungeon-archive-data.js').write_text(
    "'use strict';\n// Generated by scripts/build-dungeon-archive.py; links are provenance, not requests.\nwindow.LS2DungeonArchive = "
    + json.dumps(catalogue,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
evidence = dict(sources=['遊戲碼頭','精靈聯盟','風之樂園'],pages=[
    {k:p[k] for k in ('url','status','images')} for p in audit['pages']
],assets=audit['images'],selected=len(used),groups=len(groups))
(SITE/'research'/'dungeon-image-audit.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(f'{len(used)} cards in {len(groups)} map groups, {len(MISSING)} scoped gaps, {len(audit["pages"])} checked pages')
