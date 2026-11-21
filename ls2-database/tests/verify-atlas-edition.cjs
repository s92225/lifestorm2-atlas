/* Same-document desktop edition: one shell, saved search and unmodified map routes. */
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..');
const url=process.env.LS2_ATLAS_URL??pathToFileURL(path.join(root,'atlas-preview.html')).href;
const out=process.env.LS2_ATLAS_QA??path.join(process.env.LS2_QA,'atlas-unified');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const errors=[],external=[];
 try{
  const p=await b.newPage({viewport:{width:1440,height:940},reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.failure()?.errorText+' '+r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(url).origin)external.push(r.url());});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  async function snap(name){
   await settle();await p.evaluate(async()=>{await document.fonts.ready;for(const img of document.querySelectorAll('img'))if(img.checkVisibility())await img.decode();});
   await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  }
  const scope=p.locator('#atlas-subpage'), home=p.locator('#atlas-home'), nav=p.locator('.masthead'), q=home.locator('#finder-input');
  await p.goto(url);await home.locator('.directory-door').first().waitFor();
  await p.evaluate(()=>window.editionTestState='same document');
  const backdrop=await p.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor);
  assert.equal(await home.locator('.directory-door').count(),16);
  assert.equal(await home.locator('.record').count(),0);
  assert.equal(await home.locator('.catalogue-library').isVisible(),false);
  await snap('home-1440');
  await home.getByRole('button',{name:'長劍',exact:true}).click();
  assert.equal(await home.locator('#inspector h2').innerText(),'長劍');assert.match(await home.locator('.entry-values').innerText(),/ATK \+32[\s\S]*1,000 G/);
  await home.getByRole('link',{name:'地圖定位：拉蘭城',exact:true}).click();await scope.locator('.world-pin[data-world-id=laran].is-focused').waitFor();
  assert.equal(await p.evaluate(()=>window.editionTestState),'same document');
  assert.equal(await nav.locator('a[aria-current=page]').innerText(),'地圖');
  assert.equal(await p.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),backdrop);
  await p.goBack();await q.waitFor({state:'visible'});assert.equal(await q.inputValue(),'長劍');
  console.log('PASS 封面下可即時搜尋／瀏覽；長劍地圖定位不離開網站，返回保留搜尋');
  await nav.getByRole('link',{name:'地圖',exact:true}).click();
  await scope.getByRole('button',{name:/^冒險道場，/}).click();
  assert.match(await scope.locator('.world-inspector').innerText(),/太鼓判/);
  assert.match(await scope.locator('.world-list-note').innerText(),/文字的圖針代表傳送點或任務地點.*數字圓點表示附近有多個一般地點/);
  const kind=scope.locator('#world-kind');
  await kind.selectOption({label:'已有紅線地圖'});
  const matches=await scope.locator('.world-place-list a').evaluateAll(es=>es.map(el=>el.getAttribute('href')));
  assert.deepEqual(matches.sort(),['#/maps/b1-east?from=londinia&place=north-exit','#/maps/b1-west?from=londinia&place=dojo','#/maps/sea-tunnel?from=londinia&place=manor']);
  await kind.selectOption('');
  const mapCanvas=await scope.locator('.world-stage').evaluate(e=>getComputedStyle(e).backgroundColor);
  await snap('map-1440');
  await scope.getByRole('link',{name:'查看 B1 西側路線',exact:true}).click();
  await scope.locator('#map-id').waitFor();
  assert.equal(await scope.locator('#map-id').innerText(),'1003.dat');
  assert.ok(await scope.locator('path.route-top').count()>0);
  assert.equal(await scope.locator('.atlas-view .stage').evaluate(e=>getComputedStyle(e).backgroundColor),mapCanvas);
  await snap('b1-1440');
  await scope.locator('#next').click();assert.equal(await scope.locator('#map-id').innerText(),'1001.dat');
  await scope.locator('.page-head a').click();await scope.locator('.world-inspector:not([hidden])').waitFor();
  assert.match(await scope.locator('.world-inspector').innerText(),/太鼓判/);
  console.log('PASS 大地圖、道場、B1/B2 同色；紅線、前置及返回正常');
  await nav.getByRole('link',{name:'攻略',exact:true}).click();
  assert.equal(await scope.locator('h1').innerText(),'任務');
  assert.equal(await nav.locator('a[aria-current=page]').innerText(),'攻略');
  await snap('quests-1440');
  await scope.locator('.record-row[href="#/entry/quest-dojo"]').click();
  assert.match(await scope.locator('h1').innerText(),/太鼓判/);
  assert.equal(await nav.locator('a[aria-current=page]').innerText(),'攻略');
  await p.goto(url+'#type=monster&entry=gold-fish');
  assert.equal(await home.locator('#inspector h2').innerText(),'黃金魚人');
  console.log('PASS 攻略與條目沿用全站導覽；原圖鑑深連結仍可開啟');
  const routes=['#/home','#/catalogue/equipment','#/catalogue/magic-stones','#/catalogue/spells','#/catalogue/places','#/catalogue/monsters','#/catalogue/systems','#/catalogue/search?q=%E9%95%B7%E5%8A%8D','#/maps','#/maps/place-laran','#/maps/routes','#/maps/b1-west','#/quests','#/entry/long-sword','#/items','#/places','#/monsters','#/systems','#/coverage'];
  for(const width of [320,390,768,1024,1440]){
   await p.setViewportSize({width,height:940});
   for(const route of routes){
    await p.goto(url+route);await settle();
    const audit=await p.evaluate(()=>{
     const shown=e=>e.checkVisibility();
     const refs=[...document.querySelectorAll('svg use')].filter(shown).map(e=>e.getAttribute('href')).filter(h=>h?.startsWith('#')&&!document.getElementById(h.slice(1)));
     return {overflow:document.documentElement.scrollWidth>innerWidth,h1:[...document.querySelectorAll('h1')].filter(shown).length,refs};
    });
    assert.deepEqual(audit,{overflow:false,h1:1,refs:[]},width+' '+route);
    await p.evaluate(async()=>{
     await Promise.all([...document.images].filter(i=>i.checkVisibility()&&i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()));
    });
   }
  }
  console.log('PASS '+routes.length*5+' 個尺寸／頁面組合無橫向溢出或缺圖示');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS 離線可用；無非預期資產、JavaScript 或外部網絡錯誤');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
