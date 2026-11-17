/* v6 source disclosure, honest image usage, and accessibility regressions. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
const out=path.join(process.env.LS2_QA,'review-v6');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const checks=[],errors=[],remote=[];let expectedFailure=false;
 const check=name=>{checks.push(name);console.log('PASS '+name);};
 try{
  const p=await browser.newPage({viewport:{width:1440,height:1000}});
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!expectedFailure)errors.push(r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const go=async key=>{await p.goto(url+'#/'+key);await settle();};
  await go('home');
  const data=await p.evaluate(()=>({facts:LS2.records.length,art:LS2.records.filter(r=>r.art).length,
   places:Object.entries(LS2WorldData.places).filter(([,v])=>v.hasGroundAtCoordinate).map(([id])=>id),
   missing:Object.entries(LS2WorldData.places).filter(([,v])=>!v.hasGroundAtCoordinate).map(([id])=>id)}));
  assert.equal(data.facts,393);assert.equal(data.art,275);assert.equal(data.places.length,79);assert.equal(data.missing.length,6);
  const before=path.join(process.env.LS2_QA,'../pre-review-v6/ls2-database');
  const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  for(const file of ['data.js','catalogues.js','enrich.js','media.js','world-data.js','atlas.js','atlas-template.js','atlas.css'])assert.equal(hash(path.join(root,file)),hash(path.join(before,file)),file+' changed');
  const decoded=await p.evaluate(async ids=>Promise.all(ids.map(async id=>{const image=new Image();image.src='assets/world-previews/'+id+'.webp';await image.decode();return [image.naturalWidth,image.naturalHeight];})),data.places);
  assert.ok(decoded.every(([w,h])=>w===240&&h===180));
  check('393 條事實、275 配圖、原地圖幾何不變；79 張輕量地點縮圖可離線解碼');
  await go('entry/long-sword');
  const refs=p.locator('details.evidence');assert.equal(await refs.getAttribute('open'),null);
  assert.equal(await refs.locator('.reference-body').isVisible(),false);
  assert.equal(await p.locator('.detail-title .status').count(),0);
  await refs.locator('summary').focus();await p.keyboard.press('Enter');assert.ok(await refs.evaluate(e=>e.open));
  const actual=await refs.locator('ul a').evaluateAll(as=>as.map(a=>a.href));
  const wanted=await p.evaluate(()=>[...new Set(LS2.records.find(r=>r.id==='long-sword').sources.map(id=>LS2.sources[id].url))]);
  assert.deepEqual(actual,wanted);assert.match(await refs.innerText(),/不等於現行遊戲實測/);
  await p.keyboard.press('Space');assert.equal(await refs.evaluate(e=>e.open),false);
  const order=await refs.evaluate(e=>e.compareDocumentPosition(document.querySelector('.related-panel')));
  assert.ok(order&2,'Sources should follow useful related entries in DOM');
  check('來源預設收起且放在相關資料之後；重複網址合併，Enter／Space 可開關');
  await p.locator('[data-media]').click();
  assert.equal(await p.locator('.image-source').isVisible(),false);
  await p.locator('.image-reference summary').focus();await p.keyboard.press('Enter');assert.ok(await p.locator('.image-source').isVisible());
  await p.keyboard.press('Escape');assert.equal(await p.locator('#image-dialog').isVisible(),false);
  assert.ok(await p.locator('[data-media]').evaluate(e=>e===document.activeElement));
  for(const id of ['dojo','map-east1']){
   await go('entry/'+id);const warning=await p.evaluate(id=>LS2.records.find(r=>r.id===id).status,id);
   if(['partial','conflict'].includes(warning))assert.ok(await p.locator('.detail-title .status').isVisible());
  }
  await go('maps/place-dojo');assert.match(await p.locator('.world-caution').first().innerText(),/室內圖尚未確認/);
  await go('maps/place-'+data.missing[0]);assert.match(await p.locator('.world-local-info').innerText(),/沒有地面圖塊/);
  assert.ok(await p.locator('.world-data-caution').isVisible());
  check('圖片來源可展開；關閉還原焦點；缺圖、座標分歧、道場前置條件仍直接顯示');
  await go('entry/firna');assert.equal(await p.locator('.ground-art').getAttribute('src'),'assets/world/firna.webp');
  await p.locator('.place-map-link').click();await settle();assert.match(p.url(),/#\/maps\/place-firna$/);
  await p.goBack();await settle();assert.match(await p.locator('.ground-figure figcaption').innerText(),/非室內圖/);
  await go('entry/long-sword');assert.equal(await p.locator('.relation-link').first().isVisible(),false);
  await p.locator('.related-panel summary').click();assert.ok(await p.locator('.relation-link').first().isVisible());
  assert.equal(await p.locator('.relation-link .ground-thumb img').getAttribute('src'),'assets/world-previews/laran.webp');
  assert.equal(await p.locator('.relation-type').innerText(),'地點');
  for(const id of data.missing){await go('entry/'+id);assert.equal(await p.locator('.ground-art').count(),0);}
  await go('entry/quest-mine');assert.ok(await p.locator('.relation-link .symbolic-thumb').count()>0);
  check('村落以自己的地面圖取代共用全島圖；關聯有縮圖及類型，未確認落點不配假圖');
  for(const route of ['items','quests','places','monsters','systems','maps/routes']){
   await go(route);const coverage=p.locator('.list-coverage');assert.equal(await coverage.getAttribute('open'),null);
   assert.ok(await coverage.evaluate(e=>e.previousElementSibling.matches('.pagination,.record-list,.item-gallery,.maps-grid')));
   await coverage.locator('summary').click();assert.ok((await coverage.innerText()).length>25);
  }
  await go('maps');assert.equal(await p.locator('.world-reference').getAttribute('open'),null);
  await p.locator('.world-reference summary').click();assert.match(await p.locator('.world-reference').innerText(),/LS2Reader/);
  check('列表收錄說明移到結果之後；世界圖及既有迷宮保留按需查看的來源');
  for(const width of [1440,768,390,320]){
   await p.setViewportSize({width,height:width<650?844:1000});
   for(const key of ['home','items','places','entry/long-sword','entry/firna','entry/quest-mine','maps']){
    await go(key);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key+' '+width);
    const bad=await p.evaluate(()=>[...document.querySelectorAll('img')].filter(e=>!e.hasAttribute('alt')||!e.getAttribute('width')||!e.getAttribute('height')).map(e=>e.outerHTML));assert.deepEqual(bad,[]);
    assert.equal(await p.locator('h1').count(),1);
    const tiny=await p.locator('.reference-disclosure>summary').evaluateAll(es=>es.filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<44).length);assert.equal(tiny,0);
    if(width!==320)await p.screenshot({path:path.join(out,key.replaceAll('/','-')+'-'+width+'.png'),fullPage:true});
   }
  }
  check('1440／768／390／320px 七類頁面無溢出；圖片有尺寸與替代文字，摺疊按鈕至少 44px');
  await p.setViewportSize({width:390,height:844});await go('entry/long-sword');await p.locator('.evidence summary').click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.screenshot({path:path.join(out,'sources-open-390.png'),fullPage:true});
  await go('places');expectedFailure=true;
  const thumb=p.locator('.ground-thumb').first();await thumb.locator('img').evaluate(el=>el.src='assets/world-previews/missing-qa.webp');
  await thumb.locator('.art-fallback').waitFor({state:'visible'});expectedFailure=false;
  assert.ok(await p.locator('.record-name').first().isVisible());
  check('手機展開來源不溢出；地點縮圖失效時保留分類圖示與地名');
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  check('全部資產本機載入，無非預期 JS 或網絡錯誤');
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({data,checks,errors,remote},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
