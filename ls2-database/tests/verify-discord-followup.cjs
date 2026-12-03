'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const p=await browser.newPage({viewport:{width,height:950}}),errors=[];
   p.setDefaultTimeout(8000);
   p.on('pageerror',e=>errors.push(e.message));
   const inspector=p.locator('#inspector');
   await p.goto(base+'#/catalogue/equipment?family=bow&q='+encodeURIComponent('布爾斯迪爾')+'&entry=weapon-bow-bursdeer-web');
   await inspector.getByRole('heading',{name:'傳說之弓布爾斯迪爾',exact:true}).waitFor();
   assert.match(await inspector.locator('.entry-values').innerText(),/ATK\+68 DEF-20/);
   const acquisition=inspector.locator('.item-acquisition');
   await acquisition.getByText('備註：來源差異',{exact:true}).click();
   assert.match(await acquisition.innerText(),/Blue steel[\s\S]*尚未確認是否為同一物品/);
   await acquisition.getByRole('link',{name:/時空城・魔/}).click();
   await inspector.getByRole('heading',{name:'魔',exact:true}).waitFor();
   assert.match(await inspector.locator('.loot-index').innerText(),/Blue steel[\s\S]*布爾斯迪爾/);
   await p.goto(base+'#/catalogue/magic-stones?entry=metal-gem');
   assert.match(await inspector.locator('.stone-methods').innerText(),/無限之間[\s\S]*浮遊之間[\s\S]*現行版的掉落怪物與機率未確認/);
   assert.equal(await inspector.getByRole('link',{name:'查看浮遊之間舊圖'}).getAttribute('href'),'#/maps/archive-akka-4');
   await p.goto(base+'#/catalogue/magic-stones?entry=space-gem');
   assert.doesNotMatch(await inspector.locator('.stone-methods').innerText(),/無限之間/);
   await inspector.locator('.stone-notes summary').click();
   assert.match(await inspector.locator('.stone-notes').innerText(),/待確認線索[\s\S]*無限之間/);
   await p.goto(base+'#/quests?q='+encodeURIComponent('巨人鑰匙'));
   await p.locator('a.record-row[href="#/entry/quest-giant-chamber"]').click();
   const quest=p.locator('article.detail-main');
   assert.match(await quest.innerText(),/網頁版能否沿用這套流程尚未確認[\s\S]*15 分鐘[\s\S]*10,000 G[\s\S]*長老可免費/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS follow-up '+width+'px: weapon evidence, map hint, unconfirmed SPACE and Giant Chamber kept separate.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
