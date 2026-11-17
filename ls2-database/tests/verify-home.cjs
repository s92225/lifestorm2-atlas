/* Search-first archive: preserve the feature and history tests with the new route hierarchy. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
const out=process.env.LS2_CATALOGUE_QA??path.join(process.env.LS2_QA,'catalogue-v8');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const checks=[],errors=[],remote=[];const check=name=>{checks.push(name);console.log('PASS '+name);};
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const go=async key=>{await p.goto(url+'#/'+key);await settle();await p.locator('h1').waitFor();};
  const map=p.getByRole('link',{name:'地圖',exact:true}), menu=p.locator('#menu-toggle'), query=p.locator('#global-q'), guide=p.locator('.hub-guide');
  await go('home');
  assert.equal(await p.locator('h1').innerText(),'原版攻略圖鑑');
  assert.equal(await p.locator('.catalogue-cover #global-q').count(),1);assert.equal(await p.locator('.site-header #global-q').count(),0);
  assert.equal(await p.locator('.hub-portals,.world-stage').count(),0);assert.ok(await map.isVisible());
  assert.equal(await guide.getAttribute('open'),null);assert.equal(await guide.locator('li a').first().isVisible(),false);
  const art=await p.evaluate(async()=>({facts:LS2.records.length,items:await Promise.all([...document.querySelectorAll('.plate-art img')].map(async i=>{await i.decode();return {name:i.alt,src:i.getAttribute('src'),loaded:i.naturalWidth>0};}))}));
  assert.equal(art.facts,393);assert.deepEqual(art.items.map(o=>o.name),['長劍','木杖','LIFE 魔石']);
  for(const file of art.items)assert.ok(file.loaded&&fs.existsSync(path.resolve(root,file.src)));
  check('搜尋成為首頁主操作，舊圖同 393 筆資料仍在；地圖只保留獨立主分頁，新手攻略預設收合');
  await map.click();await p.locator('.world-stage').waitFor();assert.equal(await map.getAttribute('aria-current'),'page');
  assert.equal(await p.locator('#header-search-slot #global-q').count(),1);await p.goBack();await settle();
  assert.equal(await p.locator('.site-nav [aria-current=page]').getAttribute('data-page'),'home');
  await p.getByRole('link',{name:'瀏覽物品圖鑑',exact:true}).click();await settle();assert.match(p.url(),/#\/items$/);
  for(const page of ['places','quests','items','monsters','systems','coverage']){
   await go('home');await menu.click();
   await p.locator(`#site-directory a[data-page="${page}"]`).click();await settle();assert.ok(p.url().endsWith('#/'+page));assert.equal(await menu.getAttribute('aria-expanded'),'false');
  }
  check('地圖一撳直達；物品及其餘六個分類仍可進入，返回圖鑑並保留正確導覽狀態');
  await go('home');await guide.locator('summary').focus();await p.keyboard.press('Space');await settle();assert.ok(await guide.evaluate(el=>el.open));
  assert.deepEqual(await guide.locator('li a').evaluateAll(els=>els.map(a=>a.getAttribute('href'))),['#/entry/quest-dojo','#/entry/quest-cross','#/entry/quest-adventurer']);
  await guide.locator('li a').first().click();await settle();assert.match(p.url(),/quest-dojo$/);
  await p.goBack();await settle();assert.ok(await guide.evaluate(el=>el.open));
  await guide.locator('summary').focus();await p.keyboard.press('Enter');assert.ok(!(await guide.evaluate(el=>el.open)));
  await map.focus();assert.notEqual(await map.evaluate(el=>getComputedStyle(el).outlineStyle),'none');
  await p.keyboard.press('Enter');await p.locator('.world-stage').waitFor();
  check('新手攻略鍵盤展開／收起及返頁狀態正常；地圖分頁可用鍵盤操作');
  await go('home');await p.keyboard.press('/');assert.equal(await query.evaluate(el=>document.activeElement===el),true);
  await p.getByRole('button',{name:'長劍',exact:true}).click();assert.equal(await query.inputValue(),'長劍');
  assert.match(await p.locator('.quick-search').innerText(),/ATK \+32/);
  await p.keyboard.press('Enter');await settle();assert.equal(await p.locator('.record-row').first().locator('.record-name strong').innerText(),'長劍');
  await p.goBack();await settle();assert.equal(await query.inputValue(),'長劍');await query.fill('');
  check('試搜及全站搜尋快捷鍵可用；快覽先於結果頁，換頁只保留同一搜尋欄');
  const widths=[320,360,375,390,650,651,768,850,1024,1100,1101,1440,1920];
  for(const width of widths){
   await p.setViewportSize({width,height:width<651?844:900});await go('home');
   const stats=await p.evaluate(()=>{
    const home=document.querySelector('.catalogue-home'),ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
    const menus=[...document.querySelectorAll('.section-tabs a,#menu-toggle')];
    const bad=[...menus,...home.querySelectorAll('a,summary,button')].filter(e=>e.checkVisibility()).filter(e=>{const b=e.getBoundingClientRect();return b.width<44||b.height<44;}).map(e=>e.textContent.trim());
    const cover=document.querySelector('.catalogue-cover'), input=cover.querySelector('input').getBoundingClientRect(),tab=menus.find(a=>a.dataset.page==='maps').getBoundingClientRect();
    const photo=cover.querySelector('.catalogue-plate').getBoundingClientRect();
    return {overflow:document.documentElement.scrollWidth>innerWidth,bad,overlap:input.left<photo.right&&input.right>photo.left&&input.top<photo.bottom&&input.bottom>photo.top,dupes:ids.filter((id,i)=>ids.indexOf(id)<i), below:Math.max(input.bottom,tab.bottom)>innerHeight};
   });
   assert.equal(stats.overflow,false,width+' overflow');assert.equal(stats.overlap,false,width+' search/art overlap');assert.deepEqual(stats.dupes,[]);assert.deepEqual(stats.bad,[]);assert.equal(stats.below,false);
   if([1440,768,390].includes(width))await p.screenshot({path:path.join(out,'home-'+width+'.png'),fullPage:true,animations:'disabled'});
   await guide.locator('summary').click();await settle();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await guide.locator('summary').click();await settle();
   if([390,1440].includes(width)){
    await go('entry/long-sword');await p.locator('.enlarge-image img').evaluate(i=>i.decode());
    await p.screenshot({path:path.join(out,'long-sword-'+width+'.png'),fullPage:true,animations:'disabled'});
   }
  }
  check('320–1920px 十三種寬度：搜尋及地圖分頁首屏可見、無橫向溢出／碰撞／重複 ID，控制至少 44px');
  await p.setViewportSize({width:844,height:390});await go('home');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await map.click();await p.locator('.world-stage').waitFor();
  await p.setViewportSize({width:390,height:844});await go('home');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');
  await p.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');assert.ok(await menu.evaluate(b=>document.activeElement===b));
  await menu.click();await p.locator('.site-nav a[data-page=items]').click();await settle();assert.equal(await menu.getAttribute('aria-expanded'),'false');
  check('橫向手機、減少動態及分類選單正常；Escape 收起並還原焦點');
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);check('離線瀏覽無非預期 JS、資產載入或外部請求');
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({passed:checks.length,checks,widths,errors,remote},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
