(() => {
  const oldGuide = 'https://omega.idv.tw/gif/LIFESTORM2/ls2hk/down/';
  // Reader 1005 image: 1:16 isometric projection, cropped at (6,36).
  const b3Pixel=([e,s])=>[2*(e+s)+2,23.5*(s-e)/16+412.625];
  const b3Gems=[
    {key:'air',label:'AIR 珠 · 迷宮蜘蛛',pins:[
      ['air','AIR 珠 · 蜘蛛區',[67,85]],['air-alt','AIR 珠 · 另一舊記錄',[53,83]]],
      guidance:'由 B2 西側入口循紅線前往迷宮蜘蛛區。疾風魔石由迷宮蜘蛛掉落；另一份攻略記作東 53、南 83。',
      turns:[[135,252],[135,253],[84,253],[84,246],[67,246],[67,239],[55,239],[55,219],[39,219],[39,189],[35,189],[35,186],[21,186],[21,160],[24,160],[24,65],[69,65],[69,85],[67,85]]},
    {key:'ice',label:'冰珠 · 冰宮',pins:[['ice','冰珠 · 冰宮',[275,265]]],
      guidance:'由 B2 西側入口循紅線前往冰宮的舊攻略參考位置。冰雪魔石由隱形敵人掉落，可帶千里眼協助尋找。',
      turns:[[135,252],[118,252],[118,240],[132,240],[132,211],[105,211],[105,166],[124,166],[124,141],[192,141],[192,150],[210,150],[210,140],[263,140],[263,137],[280,137],[280,154],[274,154],[274,205],[284,205],[284,232],[280,232],[280,269],[275,269],[275,265]]}
  ].map(({turns,pins,...r})=>({...r,walking:[{points:turns.map(b3Pixel),gap:false}],
    pins:pins.map(([key,title,xy])=>({key,title,xy,pixel:b3Pixel(xy)}))}));
  const records = [
    {
      key:'b1-west', id:1003, label:'B1 西側', mapName:'地下一樓・西側',
      guidance:'沿紅線繞過石牆，從樓梯前往 B2 西側。',
      enter:'從隆特尼亞向下進入', entry:[32,23], leave:'往 B2 西側', exit:[39,14], ref:'b1.jpg'
    },
    {
      key:'b2-west', id:1001, label:'B2 西側', mapName:'地下二樓・西側',
      guidance:'沿走廊轉彎，循紅線前往另一側的樓梯，向下進入地底都市。',
      enter:'由 B1 西側進入', entry:[44,53], leave:'往 B3 地底都市', exit:[127,103], ref:'b2.jpg'
    },
    {
      key:'b3', id:1005, label:'B3 地底都市', mapName:'地下三樓・依克與席翁',
      guidance:'從依克一帶出發，沿紅線穿過地底都市，前往 B2 東側的出口。',
      enter:'由 B2 西側進入', entry:[135,252], leave:'往 B2 東側', exit:[175,106], ref:'sion.jpg',
      notice:'出口的東座標相差一格，確切位置尚未確認。',
      branches:b3Gems,branchStart:b3Pixel([135,252]),
      branchSources:[['遊戲碼頭 · 魔石取得方式','https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/lsprecious1.html'],
        ['海底隧道舊帖 · 區域座標','https://omega.idv.tw/kdb120/viewthread.php?threadid=4364&page=1&viewm=#post13014'],
        ['遊戲公開地圖 · 1005','https://retrogamedeck.com/lifestorm2/play/assets/maps/1005-1a081a01cf5409db430da99d0d3cc1945ea95b139146b08c3306e19393f09b86.json']]
    },
    {
      key:'b2-east', id:1002, label:'B2 東側', mapName:'地下二樓・東側',
      guidance:'循紅線沿走廊繞過房間，再由樓梯前往 B1 東側。',
      enter:'由 B3 地底都市進入', entry:[19,108], leave:'往 B1 東側', exit:[131,18], ref:'hb2.jpg'
    },
    {
      key:'b1-east', id:1004, label:'B1 東側', mapName:'地下一樓・東側',
      guidance:'從入口沿第一段紅線前進；傳送後，再按下一個編號繼續。紅線中斷處不代表可以直行。',
      enter:'由 B2 東側進入', entry:[74,16], leave:'返回隆特尼亞地面', exit:null, ref:'hb1.jpg',
      notice:'出口標記對應路線終點，隱藏通道及觸發格尚未確認。返回地面後，請先前往古老的洋館，再進入海底隧道。',
      nextLabel:'查看海底隧道'
    },
    {
      key:'sea-tunnel', id:499, label:'海底隧道', mapName:'隆特尼亞 → 葛利尼亞',
      guidance:'從洋館進入隧道，沿標示路線前往大陸。封印之間並非必經地點。',
      enter:'隆特尼亞一側', entry:[25,14], leave:'葛利尼亞一側', exit:[231,249],
      source:'https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/map/kaitei.jpg',
      notice:'隧道底圖有缺格；不能據空白處判斷是否可通行。地面出口約在東 529、南 1304。'
    }
  ];
  window.atlasRoutes = records.map(({ref, ...r}) => ({
    ...r,
    source:r.source || oldGuide + ref,
    ...window.routeGeometry[r.id]
  }));
})();
