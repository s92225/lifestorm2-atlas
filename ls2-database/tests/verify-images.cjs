/* Local-only image provenance, gallery, keyboard, modal and responsive regression checks. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
const out=path.join(process.env.LS2_QA,'images-v3');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const checks=[],errors=[],remote=[];let expectedFailure=false;
 const check=name=>{checks.push(name);console.log('PASS '+name);};
 try{
  const p=await browser.newPage({viewport:{width:1440,height:1000}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>{if(!expectedFailure)errors.push(r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const go=async key=>{await p.goto(url+'#/'+key);await settle();await p.locator('h1').waitFor();};
  await go('items');
  const info=await p.evaluate(()=>({entries:LS2Media.entries,missing:LS2Media.missing,unique:LS2Media.uniqueImages,
   facts:LS2.records.length,art:LS2.records.filter(r=>r.art).length,weapons:LS2.records.filter(r=>r.art&&r.equipment).length,
   axes:LS2.records.filter(r=>r.title==='手斧').map(r=>({family:r.equipment.family,matched:r.art===LS2Media.entries[r.equipment.id]})),
   wrong:LS2.records.filter(r=>r.art&&r.art.title!==(r.equipment?.title??r.title)).map(r=>r.id)}));
  assert.equal(info.facts,393);assert.equal(info.art,275);assert.equal(info.weapons,274);assert.equal(info.unique,182);
  assert.deepEqual(info.wrong,[]);assert.ok(info.axes.length===2&&info.axes.every(r=>r.matched));
  assert.deepEqual(info.missing.map(r=>r.title),['貴族之劍']);
  const seen=new Set();let bytes=0;
  for(const a of Object.values(info.entries)){
   const file=path.resolve(root,a.src);assert.ok(file.startsWith(root+path.sep));
   const body=fs.readFileSync(file);assert.equal(crypto.createHash('sha256').update(body).digest('hex'),a.sha256);
   assert.equal(body.length,a.bytes);assert.ok(a.width>0&&a.height>0&&/^https:\/\/omega\.idv\.tw\//.test(a.url));
   if(!seen.has(a.src)){seen.add(a.src);bytes+=body.length;}
  }
  assert.equal(seen.size,182);
  const decoded=await p.evaluate(async()=>Promise.all([...new Set(Object.values(LS2Media.entries).map(a=>a.src))].map(async src=>{
   const i=new Image();i.src=src;try{await i.decode();return i.naturalWidth>0?null:src;}catch{return src;}
  })));
  assert.deepEqual(decoded.filter(Boolean),[]);check('275 條目與原圖精確對應；182 檔案雜湊、尺寸、離線解碼及同名武器分型');
  assert.equal(await p.locator('.item-gallery').count(),1);
  await p.getByRole('button',{name:'列表模式',exact:true}).focus();await p.keyboard.press('Space');await settle();
  assert.equal(await p.locator('.item-gallery').count(),0);assert.match(p.url(),/view=list/);
  await p.getByRole('button',{name:'圖鑑模式',exact:true}).focus();await p.keyboard.press('Enter');await settle();
  assert.equal(await p.locator('.item-gallery').count(),1);
  await go('items?tag='+encodeURIComponent('弓')+'&tier='+encodeURIComponent('藍色')+'&view=gallery');
  await p.getByRole('button',{name:'列表模式',exact:true}).click();await settle();
  assert.match(await p.locator('.list-summary').innerText(),/^4 筆/);assert.match(p.url(),/tier=/);
  await p.locator('.item-families a').filter({hasText:'任務'}).click();await settle();
  assert.equal(await p.locator('.item-gallery').count(),0);assert.ok(!new URLSearchParams(p.url().split('?')[1]).get('tier'));
  await go('items?p=2');await p.getByRole('button',{name:'列表模式',exact:true}).click();await settle();
  assert.match(await p.locator('.list-summary').innerText(),/17–32/);
  check('圖鑑／列表支援鍵盤，切換保留篩選及分頁，分類圖示可用');
  await go('entry/weapon-sword-1fb4c682b5');assert.equal(await p.locator('.entry-figure').count(),0);
  await go('items?q='+encodeURIComponent('貴族之劍'));assert.equal(await p.locator('.item-art .symbolic-thumb').count(),1);
  await go('entry/quest-mine');
  assert.ok(await p.locator('.relation-link .sprite-thumb img').count()>0);
  assert.ok(await p.locator('.relation-link .symbolic-thumb').count()>0);
  assert.ok(await p.locator('.relation-type').count()>0);
  check('缺圖使用分類圖示而非借圖；關聯保留類型及原圖');
  await go('entry/long-sword');
  const trigger=p.getByRole('button',{name:'放大長劍圖片',exact:true});
  await trigger.click();assert.equal(await p.locator('#image-dialog').isVisible(),true);
  assert.equal(await p.locator('#image-dialog-title').innerText(),'長劍');
  assert.ok((await p.locator('.image-source').getAttribute('href')).includes('004a-6.html'));
  assert.ok(await p.locator('#close-image').evaluate(e=>document.activeElement===e));
  await p.keyboard.press('Escape');assert.equal(await p.locator('#image-dialog').isVisible(),false);
  assert.ok(await trigger.evaluate(e=>document.activeElement===e));
  await trigger.click();await p.locator('#close-image').click();assert.equal(await p.locator('#image-dialog').isVisible(),false);
  await trigger.click();await p.mouse.click(4,4);assert.equal(await p.locator('#image-dialog').isVisible(),false);
  await trigger.click();await p.evaluate(()=>location.hash='#/maps');await settle();assert.equal(await p.locator('#image-dialog').isVisible(),false);
  assert.equal(await p.locator('.world-stage').count(),1);await go('maps/routes');
  assert.equal(await p.locator('.map-preview .route-preview').count(),6);assert.ok(await p.locator('.map-preview polyline').count()>=6);
  await go('entry/map-east2');await p.locator('[data-media]').click();assert.equal(await p.locator('.lightbox-picture.map .route-preview').count(),1);
  await p.keyboard.press('Escape');await go('entry/dojo');assert.match(await p.locator('.entry-figure figcaption').innerText(),/地面入口周邊 · 非室內圖/);
  assert.equal(await p.locator('.ground-figure a').getAttribute('href'),'#/maps/place-dojo');
  check('原圖與地圖可放大，保留來源；Escape／按鈕／背景可關閉並還原焦點；地面局部圖清楚標示並可導航');
  await go('items');expectedFailure=true;
  const first=p.locator('.sprite-thumb').first();
  await first.locator('img').evaluate(el=>{el.src='assets/original/intentionally-missing-qa.gif';});
  await first.locator('.art-fallback').waitFor({state:'visible'});
  assert.equal(await first.locator('img').isVisible(),false);
  await go('entry/long-sword');await p.locator('.enlarge-image img').evaluate(el=>{el.src='assets/original/intentionally-missing-qa.gif';});
  await p.locator('.enlarge-image .media-error').waitFor({state:'visible'});expectedFailure=false;
  check('圖片載入失敗時顯示替代圖示／提示，條目仍可閱讀');
  for(const width of [1440,768,390,360]){
   await p.setViewportSize({width,height:width<650?844:1000});
   for(const route of ['items','items?view=list','maps','entry/long-sword','entry/map-east2','entry/quest-mine']){
    await go(route);
    const audit=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,
     symbols:[...document.querySelectorAll('use')].map(e=>e.getAttribute('href')).filter(id=>!document.querySelector(id)),
     small:[...document.querySelectorAll('.view-modes button')].filter(el=>{const b=el.getBoundingClientRect();return b.width<44||b.height<44;}).length}));
    assert.equal(audit.overflow,false,width+' '+route);assert.deepEqual(audit.symbols,[]);assert.equal(audit.small,0);
    if(width!==360&&['items','maps','entry/long-sword','entry/quest-mine'].includes(route))await p.screenshot({path:path.join(out,route.replaceAll('/','-')+'-'+width+'.png'),fullPage:true});
   }
   await go('entry/long-sword');await p.locator('[data-media]').click();
   const b=await p.locator('#image-dialog').boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.width<=width&&b.y+b.height<=(width<650?844:1000));
   assert.ok(await p.locator('#image-dialog img').evaluate(e=>e.complete&&e.naturalWidth>0));
   if(width===390)await p.screenshot({path:path.join(out,'lightbox-390.png')});
  }
  check('四種寬度無頁面溢出、所有 SVG 圖示有效、顯示方式按鈕至少 44px、放大視窗不超出畫面');
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);check('全程離線，無非預期圖片／JS 載入錯誤');
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({passed:checks.length,checks,entries:info.art,weapons:info.weapons,uniqueImages:seen.size,bytes,errors,remote},null,2));
  console.log(JSON.stringify({passed:checks.length,art:info.art,uniqueImages:seen.size,bytes},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
