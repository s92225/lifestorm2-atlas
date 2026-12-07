'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL;
const island='wind-grenia-363-250',temple='wind-grenia-161-98';
assert.ok(base,'Provide LS2_ATLAS_URL for the assembled site');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:950}});
   page.setDefaultTimeout(8500);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const open=async hash=>{await page.goto(base+hash);await page.locator('main h1:visible').first().waitFor();};
   await open('#/maps?region=grenia&mark=black-gate');
   const pin=page.locator('[data-field="black-gate"]');
   await pin.waitFor();
   const inspector=page.locator('#place-inspector');
   assert.match(await inspector.innerText(),/東 181\s*南 697/);
   assert.match(await inspector.innerText(),/落點與開門條件未核實/);
   assert.deepEqual(await page.evaluate(ids=>({
    old:ids.filter(id=>LS2World.byId.has(id)||LS2WorldData.places[id]),
    house:LS2WorldFieldmarks.marks.find(m=>m.xy.join(',')==='68,378')??null,
    coords:LS2WorldFieldmarks.marks.find(m=>m.id==='black-gate').xy
   }),[island,temple]),{old:[],house:null,coords:[181,697]});
   await page.locator('.world-image').evaluate(i=>i.decode());
   await open('#/maps?region=grenia&layer=transit&mark=black-gate');
   await pin.waitFor();
   assert.equal(await page.locator('[data-connection="black-gate"],[data-connection="undefined"]').count(),0);

   await inspector.getByRole('link',{name:'查看黑之島資料'}).click();
   assert.equal(await page.locator('main h1:visible').innerText(),'黑之島');
   assert.match(await page.locator('main').innerText(),/#402/);
   assert.equal(await page.locator('main .entry-figure .ground-art').count(),0);
   await open('#/maps/place-'+island);
   assert.ok(page.url().endsWith('#/entry/'+island));
   await open('#/maps/place-'+temple);
   assert.ok(page.url().endsWith('#/entry/'+temple));
   assert.equal(await page.locator('main h1:visible').innerText(),'黑之神殿');
   assert.match(await page.locator('main').innerText(),/#402 東 267／南 70–72[\s\S]*#9000 東 27／南 7/);
   assert.match(await page.locator('main').innerText(),/#9000 東 27／南 5 → #402 東 270／南 71/);
   await open('#/entry/snow-diviner-house');
   assert.equal(await page.locator('main h1:visible').innerText(),'雪之占卜師之家');
   assert.match(await page.locator('main').innerText(),/#1545[\s\S]*東 68／南 378[\s\S]*入口未核實|#1545[\s\S]*東 68／南 378[\s\S]*現行入口/);
   assert.equal(await page.locator('.world-stage,.world-record-cta').count(),0);
   await open('#/entry/quest-hero');
   const black=page.getByRole('region',{name:'黑島路線'});
   assert.match(await black.innerText(),/東 181／南 697[\s\S]*#402 東 267／南 70–72/);
   assert.equal(await black.getByText(/黑之神殿逐層座標（舊攻略/).count(),1);
   await open('#/changelog');
   await page.getByRole('link',{name:'雪之占卜師之家',exact:true}).waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: black gate, both corrected bookmarks, current temple route, historical house, quest and changelog');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
