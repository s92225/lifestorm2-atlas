'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_SITE||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';

(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [360,1440]){
   const page=await browser.newPage({viewport:{width,height:940}}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(base+'#/home');
   const preview=page.locator('#atlas-home .site-updates');
   await preview.waitFor();
   assert.ok(await preview.evaluate(n=>n.previousElementSibling.matches('.home-index-groups')&&!!(n.compareDocumentPosition(document.querySelector('footer'))&Node.DOCUMENT_POSITION_FOLLOWING)));
   const dates=loc=>loc.locator('time').evaluateAll(nodes=>nodes.map(n=>n.dateTime));
   const latest=await dates(preview);
   assert.equal(latest.length,2);
   await preview.getByRole('link',{name:'查看完整紀錄'}).click();
   const heading=page.getByRole('heading',{name:'網站更新紀錄',level:1});
   await heading.waitFor();
   assert.equal(await page.title(),'網站更新紀錄｜樂園資料庫');
   assert.ok(await heading.evaluate(n=>n===document.activeElement));
   const all=page.locator('#atlas-subpage .site-updates'),history=await dates(all);
   assert.deepEqual(history,[...history].sort().reverse());
   assert.deepEqual(latest,history.slice(0,2));
   await page.reload();
   await all.getByRole('link',{name:'轉職等級計算機',exact:true}).first().click();
   await page.locator('#star-tool-title').waitFor();
   await page.locator('footer').getByRole('link',{name:'網站更新紀錄'}).click();
   await heading.waitFor();
   await page.goto(base+'#/catalogue/equipment');
   assert.ok(await preview.isHidden());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   console.log('PASS changelog: '+width+'px');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
