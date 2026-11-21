'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const out=process.env.LS2_ATLAS_QA||path.join(process.env.LS2_QA,'folio');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const [width,height,touch] of [[320,720,true],[390,844,true],[701,830,false],[1024,860,false],[1440,940,false]]){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch});
   const denied=[],requests=[];
   await ctx.route('**/*',r=>{
    const target=new URL(r.request().url());
    if(target.origin!==new URL(url).origin){denied.push(target.href);return r.abort();}
    requests.push(target.pathname);return r.continue();
   });
   const p=await ctx.newPage();
   await p.goto(url+'#/maps');await p.locator('#atlas-subpage .world-stage').waitFor();
   assert.ok(!requests.some(u=>u.includes('meadow-print')),'地圖深連結不下載封面');
   await p.getByRole('navigation',{name:'主要導覽'}).getByRole('link',{name:'圖鑑'}).click();
   const plate=p.locator('.cover-plate'),image=plate.locator('img'),input=p.locator('#finder-input');
   await image.waitFor();
   await p.evaluate(()=>document.fonts.ready);
   const src=await image.evaluate(async e=>{await e.decode();return e.currentSrc;});
   assert.ok(await p.evaluate(()=>document.fonts.check('650 48px "Atlas Mincho"','樂園圖鑑')));
   if(touch)assert.match(src,/meadow-print-small\.webp$/);
   assert.match(await plate.locator('figcaption').innerText(),/非遊戲原圖/);
   const search=await input.boundingBox(),art=await image.boundingBox();
   if(touch)assert.ok(search.y+search.height<art.y,'手機搜尋框要先於插畫');
   else assert.ok(search.x+search.width<art.x,'桌面搜尋同插畫應該並列');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(width===390||width===1440)await p.screenshot({path:path.join(out,'folio-'+width+'.png')});
   if(width===390){
    await input.fill('長劍');
    const title=p.locator('#directory-suggestions').getByRole('link').first();
    await title.tap();
    await p.locator('#inspector').getByRole('heading',{name:'長劍',exact:true}).waitFor();
    assert.ok(!await plate.isVisible());
    await p.goBack();await plate.waitFor();
    assert.equal(await p.locator('.cover-plate').count(),1);
   }
   assert.deepEqual(denied,[]);await ctx.close();
  }
  console.log('PASS 封面同內頁隔離、插畫標示、離線字體、響應式圖片、手機搜尋直達；320–1440px 共五個尺寸');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
