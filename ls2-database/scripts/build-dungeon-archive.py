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
 ('govan', '葛樊山脈通道', M+'lsmapm20.html', '已收錄通道內一段步行路線；與兩端地面入口和相鄰樓層的連接尚未確認。', [('govan.jpg','通道原圖',R)]),
 ('black-temple', '黑之神殿', M+'lsmapm18.html', '已收錄一張有路線的原圖，樓層未確認，不能確定為 B7。', [('kurob7d.jpg','未標樓層',R)]),
 ('black-tower', '黑之塔', M+'lsmapm19.html', '此圖標有紅線，樓層未確認；不代表全塔路線。', [('nanasib1.jpg','未標樓層',R)]),
 ('lake', '湖的洞窟', M+'lsmapm8-1.html', '已收錄 B1 威斯塔、索尼爾兩側及 B3 的原圖。B2、B4 尚無原圖，亦未確認對應的 Reader 底圖。', [('mizuumi_1s.gif','B1 · 威斯塔村方向',T),('mizuumi_1n.gif','B1 · 索尼爾城方向',T),('wind-mizuumi_3.gif','B3',T)]),
 ('underwater', '鬥鷲門／海底洞窟', E+'map2.html', '第一、五層共用一張原圖，第二、四層共用另一張。此洞窟與初始島通往大陸的海底隧道不同。', [('map2-1.jpg','第一／五層 · 古老地下道',T),('map2-2.jpg','第二／四層 · 海底洞窟',T),('map2-3.jpg','第三層 · 海底通路',T)]),
 ('limestone', '鐘乳洞', M+'lsmapm11.html', '地面入口位於東 592、南 346。洞內圖只標示地形和地標，全程步行路線未確認。', [('syounyuudou.gif','洞內原圖',T)]),
 ('farumirazi', '法爾拉修洞窟', M+'lsmapm17.html', '亦稱「法魯拉夏洞窟」。已收錄 B1，地上層暫無原圖。', [('farumirazib1f.jpg','地下 B1',P)]),
 ('ice', '冰的碉堡／冰之洞窟', M+'lsmapm15-1.html', '已收錄碉堡地上一樓及洞窟 B4；中間樓層的完整路線尚未確認。', [('kori_t1.gif','冰的碉堡 · 1 樓',T),('wind-kori_d4.gif','冰之洞窟 · B4',P)]),
 ('excavated', '挖掘的地下道', M+'lsmapm7.html', '已收錄地下道 B1 與通往古老神殿的 B2 交接處，神殿本身的 B1 暫無原圖。', [('horikake.gif','地下道 B1',T),('horikake2.gif','神殿交接處 B2',T)]),
 ('ruine', '魯伊涅地下道', M+'lsmapm14-1.html', 'B1 可查看魯伊涅村及冰原兩側，出入口可能受冰牆遮擋。完整步行路線及 B2、B3 原圖尚未確認。', [('rui_ne_a.gif','B1 · 魯伊涅村方向',T),('rui_ne_w.gif','B1 · 冰原方向',T)]),
 ('ideira', '伊迪拉坑道', M+'lsmapm9.html', '部分坑道只有連接關係，沒有地形圖。分區編號用於識別原圖，不代表行走順序。', [
  ('i11a.gif','第一坑道 B1(A)',T),('i12a.gif','第一坑道 B2(A)',T),('i12b.gif','第一坑道 B2(B)',T),('i22b.gif','第二坑道 B2(B)',T),
  ('i4w.gif','第四坑道西口',T),('i4.gif','第四坑道',T),('i51b.gif','第五坑道 B1(B)',T),('i82.gif','第八坑道 B2',T)]),
 ('akka', '艾卡神殿', M+'lsmapm9.html', '亦稱阿卡神殿，與伊迪拉坑道共用接駁圖。可查閱四個房間，其餘房間尚無原圖。', [('a_sinen.gif','思念之間',T),('a_gisin.gif','疑心之間',T),('a_kyouki.gif','狂氣之間',T),('a_fuyuu.gif','浮遊之間',T)]),
 ('jungle', '密林遺跡', M+'lsmapm2-1.html', '已收錄地面一樓的五個分區。其他樓層及各區對應的地面位置尚未全部確認。', [(f'f1{x.lower()}.gif',f'1 樓 · {x} 區',T) for x in 'ABCDE']),
 ('ancient', '古代遺跡', M+'lsmapm12-1.html', '已收錄 B1、B6、B7 和 B8，其餘樓層暫無詳圖。', [('b1.gif','B1',T),('wind-b6.gif','B6',P),('wind-b7.gif','B7',T),('b8.gif','B8',P)]),
 ('hedge', '柵欄迷宮', M+'lsmapm24.html', '已收錄柵欄迷宮的地形圖。此處與「大迷宮」是否同一地點尚未確認。', [('mapm1.jpg','柵欄迷宮原圖',P)]),
 ('sigen-villa', '希肯的別墅', M+'lsmapm4.html', '已收錄地上一樓及地下 B10；B1 至 B9 暫無可讀原圖。', [('sigen_a.gif','地上 1 樓（細圖）',T),('sigen_c.gif','地下 B10',T)]),
 ('sigen-second', '希肯的挑戰書 2', M+'lsmapm5.html', '只確認第二個挑戰的 B9，不是第一個挑戰的 B10。', [('sigen2_d.gif','地下 B9',T)]),
 ('white-volcano', '白之島火山', M+'lsmapm23.html', '已收錄一張火山原圖，樓層未確認。白之島地下道和白之塔屬不同地點。', [('kazan3.jpg','未標樓層',T)]),
 ('gate', '探索之門', E+'map3.html', '各圖顯示試煉房間與地標。圖冊排列不代表試煉次序。', [(f'map3-{i:02d}.'+('gif' if i==21 else 'jpg'), n,T) for i,n in enumerate(('探索之門','勇者的勝鬨','黃金的左手','往黃泉的呼喚','奇蹟的小孩','獨眼的黑龍','少女的晚年','警鐘響起','自由與放任','冤罪之男','彼岸之星','界限與妥協','胎兒之夢','威脅','異存的擁有者','屍鬼','愛的肩膀','瞳之奧','巡禮之旅','歸巢的本能','沙漠占卜師所在處'),1)]),
 ('deception', '欺騙神殿', E+'map4.html', '原圖標示地形和部分地點，完整步行路線尚未確認。', [(f'map4-{i}.gif',f'B{i}',P if i<3 else T) for i in range(1,4)]+[('map4-4.gif','術者沙蒙所在處（細圖）',P)]),
 ('pirate', '海賊船', E+'map5.html', '字母代表原圖上的地點，不表示兩點之間可以直行。', [(f'map5-{i}.gif',f'B{i}',T) for i in range(1,4)]),
 ('old-house', '尼斯島古老小屋', E+'map6.html', '傳送受時段及開關狀態限制。原圖的排列不代表所有傳送點隨時開放。', [(f'map6-{i}.gif',label,T) for i,label in zip((2,3,4,5,6,7,1,8),('地上 1 樓','地上 2 樓','地上 3 樓（細圖）','地上 4 樓（細圖）','地下室','房子地下洞窟','地下大洞窟','地獄之間'))]),
]

# Negative evidence is scoped to the old sources actually checked.
MISSING = [
 ('冒險道場室內','已確認進入條件；室內原圖及 Reader 圖號尚未確認。地下迷宮 B1 西側不是道場室內。',[M+'lsmapm1.html',W+'003a-0.html']),
 ('未踏道場／新手道場','現有資料僅說明練功方法，尚無可讀地圖。',[W+'003a-3.html']),
 ('巴魯巴洛礦山','已確認一、二樓名稱及採礦任務，暫無礦山室內圖。',[M+'lsmapm10.html',W+'003a.html']),
 ('海岸洞窟','暫無洞內地圖。入口有崩塌記錄，現行版本的通行情況未確認。',[M+'lsmapm3.html',W+'003b-6.html']),
 ('梅洛／梅洛烏洞窟','已確認 B1 至 B3 的樓層名稱，但尚無可讀原圖。入口有崩塌記錄，通行情況未確認。',[M+'lsmapm25-1.html',W+'003b-7.html']),
 ('斯溫蒂／史文迪洞窟','已確認樓層名稱，尚無可讀的樓層圖。',[M+'lsmapm16-1.html',W+'003b-16.html']),
 ('阿魯達那王陵墓','已確認樓層名稱，暫無層圖。入口有崩塌記錄，通行情況未確認。',[M+'lsmapm6-1.html',W+'003b-8.html']),
 ('白之島地下道','已收錄樓層名稱及文字路線，室內地圖尚未確認。',[M+'lsmapm21.html','https://omega.idv.tw/gif/LIFESTORM2/ls2_soul/explorer.htm']),
 ('白之塔','現有樓層、怪物和物品記錄，尚無可讀的樓層圖。',[M+'lsmapm22.html']),
 ('盜賊的據地','已確認一、二樓及房間名稱，暫無地圖。',[M+'lsmapm31.html']),
 ('迷樣洞窟','已收錄地面座標；洞內地圖及與其他洞窟的關係尚未確認。',[E+'map.html']),
 ('大迷宮','尚無可讀原圖；與柵欄迷宮是否同一地點尚未確認。',[W+'003b-1.html',M+'lsmapm24.html']),
 ('古老的神殿本體','已確認神殿 B2 與挖掘的地下道相連。B1 只餘樓層名稱，暫無地圖。',[M+'lsmapm7.html',W+'003b-14.html']),
 ('兩個未具名地下道落點／矮人山寨','已有地面座標，但與已收錄地下道的連接關係尚未確認。',[W.replace('/003/','/002/')+'002a.html']),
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
