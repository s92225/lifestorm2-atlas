/* Run with LS2_QA set to the existing Playwright package directory; uses headless Chrome. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
const out=path.join(process.env.LS2_QA,'navigation-v2');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const errors=[],checks=[];
 const check=(name)=>{checks.push(name);console.log('PASS '+name);};
 try{
  const p=await browser.newPage({viewport:{width:1440,height:1000}});
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()));
  const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const go=async key=>{await p.goto(url+'#/'+key);await settle();await p.locator('h1').waitFor();};
  await go('home');
  const data=await p.evaluate(()=>{
   const db=LS2,ids=new Set(db.records.map(r=>r.id)),bad=[];
   for(const r of db.records){
    if(!db.types[r.kind]||!db.regions[r.region]||!db.statuses[r.status]||!r.summary||!r.sources?.length)bad.push('fields '+r.id);
    for(const id of r.related??[])if(!ids.has(id))bad.push('related '+id);
    for(const s of [...r.sources,...(r.variants??[]).map(v=>v.source)])if(!db.sources[s])bad.push('source '+s);
   }
   for(const [id,groups] of Object.entries(db.relations)){if(!ids.has(id))bad.push(id);for(const [,references] of groups)for(const ref of references)if(!ids.has(ref))bad.push(ref);}
   const covered=new Set(db.coverage.filter(c=>c.id.startsWith('weapon-')).flatMap(c=>c.ids));
   return {count:db.records.length,unique:ids.size,bad,counts:Object.fromEntries(Object.keys(db.types).map(k=>[k,db.records.filter(r=>r.kind===k).length])),weapons:LS2Catalogues.weapons.length,covered:covered.size,
    axes:db.records.filter(r=>r.title==='手斧').map(r=>r.equipment.family),unknownPrice:db.records.find(r=>r.title==='蝙蝠之杖')?.equipment.price,
    coordinateRows:LS2Catalogues.places.length,sourceRows:db.coverage.map(c=>[c.id,c.rows,c.ids.length])};
  });
  assert.equal(data.count,data.unique);assert.deepEqual(data.bad,[]);assert.equal(data.weapons,275);assert.equal(data.covered,275);assert.equal(data.coordinateRows,87);assert.deepEqual(data.axes.sort(),['斧','爪']);assert.equal(data.unknownPrice,null);
  check('資料唯一性、全部引用、275 筆武器及 87 行座標；同名不誤併、未知價格不補零');
  for(const page of ['places','quests','items','monsters','systems','coverage','maps','home']){
   if(page!=='maps'&&page!=='home')await p.locator('#menu-toggle').click();
   await p.locator(`.site-nav a[data-page="${page}"]`).click();await settle();
   assert.equal(await p.locator('.site-nav [aria-current="page"]').getAttribute('data-page'),page);
   assert.equal(await p.locator('h1').count(),1);
   if(page!=='home')assert.equal(await p.locator('.home-feature').count(),0);
  }
  check('八個分類頁獨立顯示，共用頁首與導覽');
  await go('entry/quest-mine');
  const group=p.locator('.relation-group').filter({has:p.getByRole('heading',{name:'收集並交付',exact:true})});
  assert.equal(await group.locator('.relation-type').innerText(),'物品');
  await group.locator('a[href="#/entry/ore"]').click();await settle();
  assert.equal(await p.locator('h1').innerText(),'巴爾巴羅礦');
  assert.equal(await p.locator('.site-nav [aria-current="page"]').getAttribute('data-page'),'items');
  await p.goBack();await settle();assert.equal(await p.locator('h1').innerText(),'迪克的任務 2：採礦');
  check('任務 → 有類型及用途的物品連結 → 返回任務');
  await go('items?tag='+encodeURIComponent('弓')+'&tier='+encodeURIComponent('藍色'));
  assert.match(await p.locator('.list-summary').innerText(),/^4 筆/);
  await p.locator('.record-row').first().click();await settle();await p.goBack();await settle();
  assert.match(p.url(),/tier=/);assert.match(await p.locator('.list-summary').innerText(),/^4 筆/);
  await go('items?p=2');assert.match(await p.locator('.list-summary').innerText(),/17–32/);
  await p.locator('.pagination a').last().click();await settle();assert.match(await p.locator('.list-summary').innerText(),/33–48/);
  check('武器類型、色階篩選、分頁與返回保留條件');
  for(const [q,name] of [['霍布蘭克','赫普蘭葛村'],['1185,814','黃金魚人'],['東 688 南 1270','拉蘭城'],['1002','地下迷宮 B2 東側']]){
   await p.locator('#global-q').fill(q);await p.locator('#global-search button').click();await settle();
   assert.match(await p.locator('.record-row').first().innerText(),new RegExp(name));
  }
  await go('search?q='+encodeURIComponent('<script>不存在</script>'));
  assert.equal(await p.locator('.empty').count(),1);assert.equal(await p.locator('#content script').count(),0);
  check('別名、XY、地圖編號、空結果與文字安全轉義');
  await go('entry/map-east2');await p.locator('.map-cta').click();await settle();
  assert.equal(await p.locator('#map-id').innerText(),'1002.dat');assert.ok(p.url().includes('/ls2-database/index.html#/maps/b2-east'));
  assert.equal(await p.locator('iframe').count(),0);assert.equal(await p.locator('.brand strong').innerText(),'樂園資料庫');
  for(const [key,id] of [['b1-west',1003],['b2-west',1001],['b3',1005],['b2-east',1002],['b1-east',1004],['sea-tunnel',499]]){
   await go('maps/'+key);assert.equal(await p.locator('#map-id').innerText(),id+'.dat');
   const image=await p.locator('#map-image').getAttribute('href');assert.ok(fs.existsSync(path.resolve(root,image)));
   assert.ok(await p.locator('.route-top').count()>0);
  }
  await go('maps/b1-east');assert.equal(await p.locator('.transfer-button').count(),4);await p.locator('.transfer-button').nth(2).click();await settle();assert.equal(await p.locator('#zoom-readout').innerText(),'155%');
  await p.locator('#route-toggle').click();await settle();assert.equal(await p.locator('#route-layer').isVisible(),false);await p.locator('#route-toggle').click();await settle();assert.equal(await p.locator('#route-layer').isVisible(),true);
  await p.locator('#zoom-reset').click();await settle();await p.locator('#zoom-in').click();await settle();assert.equal(await p.locator('#zoom-readout').innerText(),'130%');
  const dragBefore=await p.locator('#map-svg').getAttribute('viewBox'),box=await p.locator('#stage').boundingBox();
  await p.mouse.move(box.x+50,box.y+60);await p.mouse.down();await p.mouse.move(box.x+135,box.y+100,{steps:6});await p.mouse.up();assert.notEqual(await p.locator('#map-svg').getAttribute('viewBox'),dragBefore);
  const vb=await p.locator('#map-svg').getAttribute('viewBox');await p.locator('#stage').focus();await p.keyboard.press('ArrowRight');assert.notEqual(await p.locator('#map-svg').getAttribute('viewBox'),vb);
  await p.locator('#next').click();await settle();assert.equal(await p.locator('#map-id').innerText(),'499.dat');await p.goBack();await settle();assert.equal(await p.locator('#map-id').innerText(),'1004.dat');
  await go('maps/b1-west');await p.locator('.pin[data-role="exit"]').click();await settle();assert.equal(await p.locator('#map-id').innerText(),'1001.dat');
  check('六張地圖整合、紅線、四段傳送、縮放、鍵盤、出口及樓層歷史');
  await go('maps/invalid');assert.match(await p.locator('h1').innerText(),/搵唔到/);await go('maps/b3');assert.equal(await p.locator('#map-id').innerText(),'1005.dat');
  await p.goto(url+'#kind=item&entry=ore');await settle();assert.equal(await p.locator('h1').innerText(),'巴爾巴羅礦');
  await p.goto(pathToFileURL(path.resolve(root,'../interactive-map/index.html')).href+'#b2-east');
  await p.waitForURL(/ls2-database.*maps\/b2-east/);assert.equal(await p.locator('#map-id').innerText(),'1002.dat');
  await p.locator('.skip').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('#content').evaluate(el=>document.activeElement===el),true);
  check('舊條目網址與舊地圖轉址、無效網址復原、跳至內容');
  for(const width of [1440,768,390,360]){
   await p.setViewportSize({width,height:width<650?844:1000});
   for(const [key,filename] of [['home','home'],['items','items'],['entry/quest-mine','quest'],['maps/b2-east','map'],['coverage','coverage']]){
    await go(key);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${width} ${key} overflow`);
    const duplicateIds=await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(el=>el.id);return ids.filter((id,i)=>ids.indexOf(id)<i);});assert.deepEqual(duplicateIds,[]);
    if(width!==360)await p.screenshot({path:path.join(out,`${filename}-${width}.png`),fullPage:true});
   }
  }
  check('1440 / 768 / 390 / 360px 五類頁面無橫向溢出或重複 ID');
  await p.setViewportSize({width:390,height:844});await go('home');
  await p.locator('#menu-toggle').click();await settle();assert.equal(await p.locator('#menu-toggle').getAttribute('aria-expanded'),'true');await p.locator('.site-nav [data-page="items"]').click();await settle();assert.equal(await p.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
  assert.equal(await p.locator('select[name="tag"]').isVisible(),false);await p.locator('.filter-toggle').click();await settle();await p.locator('select[name="tag"]').selectOption('弓');await settle();assert.match(await p.locator('.list-summary').innerText(),/^33 筆/);
  await go('maps/b1-west');await p.locator('#floor-select').selectOption('b3');await settle();assert.equal(await p.locator('#map-id').innerText(),'1005.dat');
  check('手機目錄、收合篩選及樓層選單');
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await phone.goto(url+'#/maps/b2-west');await phone.locator('#stage').scrollIntoViewIfNeeded();
  const cdp=await phone.context().newCDPSession(phone),mb=await phone.locator('#stage').boundingBox(),mx=mb.x+mb.width/2,my=mb.y+mb.height*.25;
  const fingers=d=>[{x:mx-d,y:my,id:1},{x:mx+d,y:my,id:2}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(28)});
  for(const d of [35,45,60])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers(d)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.ok(parseInt(await phone.locator('#zoom-readout').innerText())>120);await phone.close();
  check('滑鼠拖移及手機雙指縮放');
  assert.deepEqual(errors,[]);check('無瀏覽器 JS 或資產載入錯誤');
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({data,checks,errors},null,2));console.log(JSON.stringify({data,passed:checks.length},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
