(() => {
  const oldGuide = 'https://omega.idv.tw/gif/LIFESTORM2/ls2hk/down/';
  const records = [
    {
      key:'b1-west', id:1003, label:'B1 西側', mapName:'地下一樓・西側',
      guidance:'沿紅線繞過石牆，去通往 B2 西側嘅樓梯。',
      enter:'從隆特尼亞落嚟', entry:[32,23], leave:'往 B2 西側', exit:[39,14], ref:'b1.jpg'
    },
    {
      key:'b2-west', id:1001, label:'B2 西側', mapName:'地下二樓・西側',
      guidance:'順住走廊轉彎，跟紅線去另一邊嘅樓梯，落到地底都市。',
      enter:'從 B1 西側落嚟', entry:[44,53], leave:'往 B3 地底都市', exit:[127,103], ref:'b2.jpg'
    },
    {
      key:'b3', id:1005, label:'B3 地底都市', mapName:'地下三樓・依克與席翁',
      guidance:'由依克一帶出發，跟紅線穿過地底都市，去通往 B2 東側嘅出口。',
      enter:'從 B2 西側落嚟', entry:[135,252], leave:'往 B2 東側', exit:[175,106], ref:'sion.jpg',
      notice:'早期攻略亦有記出口為東 174、南 106；呢度保留較常用嘅座標。'
    },
    {
      key:'b2-east', id:1002, label:'B2 東側', mapName:'地下二樓・東側',
      guidance:'跟紅線上行，沿走廊繞過房間，去連接 B1 東側嘅樓梯。',
      enter:'從 B3 地底都市上嚟', entry:[19,108], leave:'往 B1 東側', exit:[131,18], ref:'hb2.jpg'
    },
    {
      key:'b1-east', id:1004, label:'B1 東側', mapName:'地下一樓・東側',
      guidance:'由入口跟第一段紅線，傳送後再跟地圖上下一個號碼。紅線斷開唔係一條直路。',
      enter:'從 B2 東側上嚟', entry:[74,16], leave:'返回隆特尼亞地面', exit:null, ref:'hb1.jpg',
      notice:'出口標記跟舊圖終點；隱藏通道同實際觸發格仍待核。返到地面後，要先到古老的洋館先可以入海底隧道。',
      nextLabel:'查看海底隧道'
    },
    {
      key:'sea-tunnel', id:499, label:'海底隧道', mapName:'隆特尼亞 → 葛利尼亞',
      guidance:'由洋館入隧道，跟舊圖路線去大陸方向。封印之間唔係必經點。',
      enter:'隆特尼亞一側', entry:[25,14], leave:'葛利尼亞一側', exit:[231,249],
      source:'https://omega.idv.tw/gif/LIFESTORM2/ls2-mickis/lsdata/map/kaitei.jpg',
      notice:'隧道備份有缺格，唔好當空白位置可以行。出隧道後，地面出口約喺東 529、南 1304。'
    }
  ];
  window.atlasRoutes = records.map(({ref, ...r}) => ({
    ...r,
    source:r.source || oldGuide + ref,
    ...window.routeGeometry[r.id]
  }));
})();
