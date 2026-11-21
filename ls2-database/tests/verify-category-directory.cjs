'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=process.env.LS2_ATLAS_URL??pathToFileURL(path.join(root,'atlas-preview.html')).href;
const out=process.env.LS2_ATLAS_QA??path.join(process.env.LS2_QA,'category-directory');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1516,height:1060},reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(url).origin)external.push(r.url());});
  const home=p.locator('#atlas-home'),q=home.locator('#finder-input'),lib=home.locator('.catalogue-library'),dir=home.locator('#catalogue-directory');
  const heading=p.locator('#catalogue-title'),scope=p.locator('#inspector'),suggest=p.locator('#directory-suggestions');
  const categoryLink=label=>dir.getByRole('link',{name:label,exact:true});
  const backHome=async()=>{await p.locator('.masthead').getByRole('link',{name:'圖鑑',exact:true}).click();await dir.waitFor();};
  async function snap(name,fullPage=false){
   await p.evaluate(async()=>{await document.fonts.ready;for(const img of document.images)if(img.checkVisibility()&&img.getBoundingClientRect().height)await img.decode();});
   await p.screenshot({path:path.join(out,name+'.png'),fullPage,animations:'disabled'});
  }
  await p.goto(url+'#/home');await dir.waitFor();
  assert.equal(await dir.locator('a.directory-door').count(),16);
  assert.equal(await dir.getByRole('link',{name:/二轉 · 探險家/}).getAttribute('href'),'#/entry/quest-explorer');
  assert.equal(await lib.isVisible(),false);
  assert.equal(await p.locator('#records .record').count(),0);
  assert.equal(await scope.locator('article').count(),0);
  const categoryPaths=[
   ['裝備與道具','equipment','item'],['魔石','magic-stones','gem'],['魔法配方','spells','recipe'],
   ['地點','places','place'],['怪物','monsters','monster'],['遊戲系統','systems','system']
  ];
  await snap('home-desktop');
  for(const [label,slug,kind] of categoryPaths){
   await categoryLink(label).click();await p.waitForURL(u=>u.hash==='#/catalogue/'+slug);
   await p.getByRole('heading',{name:label,exact:true,level:1}).waitFor();
   assert.equal(await dir.isVisible(),false);
   assert.equal(await lib.isVisible(),true);
   assert.ok(await lib.locator('.record').count()>0);
   const distinct=await lib.locator('[data-entry]').evaluateAll(cards=>[...new Set(cards.map(a=>{const r=window.LS2.records.find(x=>x.id===a.dataset.entry);return r.stone?'gem':r.recipe?'recipe':r.kind;}))]);
   assert.deepEqual(distinct,[kind]);
   if(kind!=='recipe')assert.equal(await scope.isVisible(),false);
   await p.reload();await heading.waitFor();assert.equal(await heading.innerText(),label);
   await home.locator('#catalogue-crumb').getByRole('link',{name:'圖鑑首頁'}).click();await dir.waitFor();
  }
  for(const [label,hash] of [['互動地圖','#/maps'],['任務攻略','#/quests']]){
   await categoryLink(label).click();await p.waitForURL(u=>u.hash===hash);await p.locator('#atlas-subpage h1').waitFor();
   await backHome();
  }
  console.log('PASS 首頁 16 個入口，無清單或詳情；各分類有獨立網址、篩選範圍和重新整理支援');

  await categoryLink('裝備與道具').click();await p.getByRole('heading',{name:'裝備與道具',exact:true,level:1}).waitFor();
  await lib.locator('.category-switch summary').click();
  await lib.getByRole('link',{name:'魔石',exact:true}).click();
  await p.waitForURL(u=>u.hash==='#/catalogue/magic-stones');
  await p.goBack();await p.waitForURL(u=>u.hash==='#/catalogue/equipment');
  await p.getByRole('heading',{name:'裝備與道具',exact:true,level:1}).waitFor();
  assert.equal(await lib.locator('.category-switch').getAttribute('open'),null);
  await backHome();
  await q.fill('長劍');await suggest.waitFor();
  assert.equal(new URL(p.url()).hash,'#/home');
  assert.equal(await lib.isVisible(),false);
  assert.equal(await suggest.locator('li a').first().getAttribute('href'),'#/catalogue/equipment?entry=long-sword');
  await snap('home-search');
  await q.press('ArrowDown');await p.keyboard.press('Enter');
  await scope.getByRole('heading',{name:'長劍',exact:true}).waitFor();
  assert.match(await scope.locator('.entry-values').innerText(),/ATK \+32[\s\S]*1,000 G/);
  await p.goBack();await dir.waitFor();
  await q.fill('冒險道場');await q.press('Enter');
  await p.waitForURL(u=>u.hash.includes('#/catalogue/search?q='));
  await scope.getByRole('heading',{name:'冒險道場',exact:true}).waitFor();
  await q.fill('不存在xyz');await lib.getByRole('heading',{name:'找不到「不存在xyz」',exact:true}).waitFor();
  assert.equal(await lib.locator('.record').count(),0);
  await lib.getByRole('button',{name:'清除篩選'}).click();
  await lib.getByRole('heading',{name:'請輸入名稱或座標',exact:true}).waitFor();
  assert.equal(await q.inputValue(),'');assert.equal(await lib.locator('.record').count(),0);
  console.log('PASS 分類切換及上一頁；首頁快搜鍵盤直達、獨立全站搜尋及空結果');

  await p.goto(url+'#type=recipe&page=6&entry=recipe-0000');
  await scope.getByRole('heading',{name:'回復',exact:true}).waitFor();
  await p.waitForURL(u=>u.hash.includes('#/catalogue/spells?'));
  await snap('category-spells');
  await p.setViewportSize({width:390,height:844});
  await p.goto(url+'#/home');await dir.waitFor();await snap('home-mobile',true);
  for(const width of [320,390,768,1024]){
   await p.setViewportSize({width,height:844});
   for(const route of ['#/home','#/catalogue/equipment','#/catalogue/magic-stones?entry=life-gem','#/catalogue/spells?entry=recipe-1000']){
    await p.goto(url+route);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,width+' '+route);
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS 舊書籤轉新版、320–1516px、地圖同攻略入口、無資產錯誤及外站請求');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
