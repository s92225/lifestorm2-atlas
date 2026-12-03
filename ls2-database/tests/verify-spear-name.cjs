'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const id='weapon-spear-0e6592c428',title='平靜之槍',alias='多拉恩奇萊薩';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:950}}),errors=[];
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   const panel=page.locator('#inspector'),heading=panel.getByRole('heading',{name:title,exact:true});
   const item=page.locator('a.equipment-link[data-entry="'+id+'"]');
   const itemUrl='#/catalogue/equipment?family=spear&entry='+id;
   await page.goto(base+itemUrl);
   await heading.waitFor();
   assert.match(await item.innerText(),/平靜之槍.*\s+武器.*黃色/);
   assert.match(await panel.innerText(),/ATK\+70[\s\S]*希多拉恩[\s\S]*冰之洞窟 B4[\s\S]*麻痺/);
   await panel.locator('img').first().evaluate(img=>img.decode());
   await panel.getByRole('link',{name:/希多拉恩/}).click();
   const drop=panel.locator('.loot-index a[href*="entry='+id+'"]');
   assert.match(await drop.innerText(),new RegExp(title));
   await drop.click();
   await heading.waitFor();
   for(const name of [title,alias]){
    await page.goto(base+'#/catalogue/equipment?family=spear&q='+encodeURIComponent(name));
    await heading.waitFor();
    assert.equal(await item.count(),1);
   }
   await page.goto(base+'#/changelog');
   await page.getByRole('link',{name:title,exact:true}).click();
   await heading.waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: new name, both search terms, existing link/image/stats/effect, monster backlink and changelog.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
