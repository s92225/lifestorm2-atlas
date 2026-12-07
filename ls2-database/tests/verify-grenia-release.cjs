'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL;
const landmark='wind-grenia-1364-187';
const asset='/assets/world/';
assert.ok(base,'Provide LS2_ATLAS_URL for the packaged atlas entry');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const errors=[];
  async function open(p,hash){
   await p.goto(base+hash);
   const img=p.locator('.world-image');
   await img.evaluate(i=>i.decode());
   return img;
  }
  async function verifyImage(img,key){
   const actual=await img.evaluate((i,key)=>{
    const patch=LS2GreniaTerrain.views[key],old=LS2WorldData.regions[key]??LS2WorldData.places[key];
    return {src:i.getAttribute('src'),width:i.naturalWidth,height:i.naturalHeight,patch,old};
   },key);
   assert.equal(actual.src,actual.patch.src);
   assert.equal(actual.patch.baseSha256,actual.old.sha256);
   assert.deepEqual([actual.width,actual.height],[actual.old.width,actual.old.height]);
  }
  for(const width of [1440,390]){
   const p=await browser.newPage({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
   p.on('pageerror',e=>errors.push(e.message));
   const world=await open(p,'#/maps?region=grenia');
   await verifyImage(world,'grenia');
   await p.locator('.world-terrain-notice').waitFor({state:'visible'});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const oldZoom=await p.locator('.world-zoom').textContent();
   await p.locator('[data-map-action=in]').click();
   assert.notEqual(await p.locator('.world-zoom').textContent(),oldZoom);
   const crop=await open(p,'#/maps/place-'+landmark);
   await verifyImage(crop,landmark);
   await p.locator('.world-terrain-notice').waitFor({state:'visible'});
   assert.match(await p.locator('.world-local-info').textContent(),/東 1364 · 南 187/);
   assert.match(await p.locator('.world-local-info').textContent(),/不作傳送入口/);
   assert.equal(await p.locator('.world-local-info .primary').count(),0);
   assert.equal(await p.locator('[data-legacy-ground]').isVisible(),false);
   assert.ok(await p.evaluate(key=>LS2WorldFieldmarks.marks.every(m=>m.layer!=='transit'||m.xy?.join(',')!=='1364,187')&&
      !LS2WorldData.places[key].hasGroundAtCoordinate,landmark));
   const original=await open(p,'#/maps?region=londinia');
   assert.equal(await original.getAttribute('src'),'assets/world/londinia.webp');
   assert.equal(await p.locator('.world-terrain-notice').count(),0);
   await p.goto(base+'#/changelog');
   await p.getByRole('link',{name:'探求之門地面局部圖',exact:true}).first().waitFor();
   await p.close();
   console.log('PASS '+width+'px: approved map and crop, projection size, landmark only, unchanged other region, changelog');
  }
  const fallback=await browser.newPage();
  fallback.on('pageerror',e=>errors.push(e.message));
  await fallback.route('**'+asset+'grenia-ground-*.webp',r=>r.abort());
  await fallback.goto(base+'#/maps?region=grenia');
  await fallback.waitForFunction(()=>{const img=document.querySelector('.world-image');return img?.getAttribute('src')==='assets/world/grenia.webp'&&img.complete&&img.naturalWidth===6416;});
  assert.equal(await fallback.locator('.world-legacy-notice').isVisible(),true);
  assert.equal(await fallback.locator('.world-terrain-notice').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS: legacy original automatically loads if the supplement cannot be fetched');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
