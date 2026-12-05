'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const start=process.env.LS2_START_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try {
  for(const width of [360,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
   await page.goto(start);
   // The public root redirects to the atlas. Wait for its deferred navigation handlers.
   await page.waitForFunction(()=>Boolean(window.LS2AtlasCatalogue));
   const menu=page.locator('#atlas-sections'),trigger=menu.locator('summary');
   await trigger.focus();await trigger.press('Enter');await menu.getByText('言靈魔法').waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const box=await menu.locator('.section-popover').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width);
   await page.keyboard.press('Escape');assert.ok(await trigger.evaluate(el=>document.activeElement===el&&!el.parentElement.open));
   await trigger.click();await menu.getByText('言靈魔法').click();
   const rows=page.locator('.word-sheet tbody tr');await rows.first().waitFor();
   assert.deepEqual(await rows.locator('th').allTextContents(),['風之精靈啊請傾聽我的邀請','和精靈解約 ICE','年輕時代的記憶','保護我的精靈們啊']);
   assert.match(await rows.nth(0).innerText(),/現實時間 2 小時 30 分鐘/);
   assert.match(await rows.nth(1).innerText(),/不會退還/);assert.match(await rows.nth(3).innerText(),/不會疊加/);
   assert.ok(!await menu.evaluate(el=>el.open));
   await trigger.click();await menu.getByText('遊戲系統').click();
   await page.locator('#skills-door').click();const entries=page.locator('#records [data-entry]');assert.equal(await entries.count(),19);
   await page.locator('#records [data-entry="clairvoyance"]').click();
   const sheet=page.locator('.skill-sheet');assert.equal(await sheet.locator('h2').innerText(),'千里眼');assert.equal(await sheet.locator('dt').count(),5);
   await sheet.locator('.map-action').click();await page.locator('#mentor-goal').waitFor();
   assert.equal(await page.locator('#mentor-goal').inputValue(),'sight');
   assert.match(await page.locator('#mentor-jump option:checked').innerText(),/^19\s+千里眼/);
   assert.equal(await page.locator('#mentor-jump option').count(),19);
   const route=page.url();
   await page.locator('#site-nav [data-page=maps]').click();
   await page.locator('.wf-start').click();await page.locator('.wf-pin[data-field="sand-clock-start"]').waitFor();
   assert.equal(await page.locator('.wf-pin').count(),1);
   await page.locator('.wf-all-marks').check();assert.ok(await page.locator('.wf-pin').count()>1);
   const toolbar=page.locator('.world-toolbar'),more=toolbar.locator('.world-more');
   const castle=toolbar.getByRole('link',{name:/時空城.*樓層地圖/});
   assert.equal(await castle.getAttribute('href'),'#/maps/timecastle');
   assert.match(await toolbar.locator('[data-region="londinia"]').getAttribute('href'),/region=londinia.*layer=quest/);
   assert.equal(await more.getAttribute('open'),null);
   const castleBox=await castle.boundingBox();
   assert.ok(castleBox&&castleBox.x>=0&&castleBox.x+castleBox.width<=width&&castleBox.height>=44);
   await castle.focus();await castle.press('Enter');
   await page.getByRole('heading',{level:1,name:'時空城',exact:true}).waitFor();
   await page.goBack();
   await page.locator('.wf-pin[data-field="sand-clock-start"]').waitFor();
   assert.equal(await more.locator('a[href="#/maps/timecastle"]').count(),0);
   assert.ok(!await more.locator('a').first().isVisible());
   await more.locator('summary').click();await more.getByRole('link',{name:'樓層列表'}).click();await page.waitForURL(u=>u.hash==='#/maps/routes');
   assert.deepEqual(errors,[]);console.log('PASS '+width+'px: '+route+'; map topics and floor directory passed');await page.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
