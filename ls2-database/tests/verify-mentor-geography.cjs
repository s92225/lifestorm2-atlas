'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const out=process.env.LS2_ATLAS_QA||process.env.LS2_QA;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await browser.newPage({viewport:{width:1355,height:935}}),errors=[];
  p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const $=s=>p.locator(s), settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const reset=async()=>{await $('[data-geo-action="fit"]').click();await settle();};
  const geometry=()=>p.evaluate(()=>{
   const stage=document.querySelector('.mg-stage').getBoundingClientRect(),sheet=document.querySelector('.mentor-sheet').getBoundingClientRect();
   const pins=[...document.querySelectorAll('.mg-pin:not([hidden])')].map(el=>el.getBoundingClientRect());
   const collision=pins.some((a,i)=>pins.slice(i+1).some(b=>a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5));
   return {pins:pins.length,collision,clipped:pins.some(a=>a.left<stage.left-1||a.right>stage.right+1||a.top<stage.top-1||a.bottom>stage.bottom+1),
    overlay:stage.left<sheet.right-.5&&stage.right>sheet.left+.5&&stage.top<sheet.bottom-.5&&stage.bottom>sheet.top+.5,
    overflow:document.documentElement.scrollWidth>innerWidth,caption:parseFloat(getComputedStyle(document.querySelector('.mg-pin span')).fontSize),info:parseFloat(getComputedStyle(document.querySelector('.mg-reading-anchor p')).fontSize)};
  });
  await p.goto(url+'#/entry/quest-explorer?view=terrain&station=mage&region=mainland');
  const seen=new Set();
  for(const [key,n] of [['mainland',17],['island',4]]){
   await $('[data-geo-region="'+key+'"]').click();await reset();
   const asset=await $('.mg-terrain').getAttribute('src'),svg=await (await p.request.get(new URL(asset,url).href)).text();assert.ok((svg.match(/<path /g)||[]).length>=5&&!/<image|data:image/i.test(svg));
   const hits=await $('.mg-pin:visible').evaluateAll(bs=>bs.map(b=>b.dataset.geoPin));assert.equal(hits.length,n);
   for(const id of hits){await $('[data-geo-pin="'+id+'"]').click();assert.equal(await $('#mentor-jump').inputValue(),id);seen.add(id);}
  }
  assert.equal(seen.size,19);await $('[data-geo-pin="sword"]').click();assert.match(await $('.mg-reading-anchor').innerText(),/入口/);assert.match(await $('.mentor-place').innerText(),/149.*115/);assert.doesNotMatch(await $('.mg-reading-anchor span').innerText(),/149.*115/);
  await $('[data-geo-pin="mage"]').click();await $('[data-other-shore]').click();assert.equal(await $('#mentor-jump').inputValue(),'mage');assert.match(await $('.mg-reading-anchor small').innerText(),/有差異/);
  await $('.mg-stage').focus();await p.keyboard.press('+');await p.keyboard.press('ArrowDown');await p.keyboard.press('0');assert.equal(await $('.mg-zoom').innerText(),'100%');
  const font=await $('.mg-pin span').first().evaluate(el=>getComputedStyle(el).fontSize);
  for(let i=0;i<6;i++)await $('[data-geo-action="in"]').click();
  assert.equal(await $('.mg-zoom').innerText(),'1000%');assert.equal(await $('.mg-pin span').first().evaluate(el=>getComputedStyle(el).fontSize),font);await reset();
  for(const [width,height] of [[1355,935],[1024,768],[768,914],[390,844],[320,680],[844,390]]){
   await p.setViewportSize({width,height});await reset();const g=await geometry();
   assert.ok(g.pins===17&&!g.collision&&!g.clipped&&!g.overlay&&!g.overflow&&g.caption>=13&&g.info>=14,`${width}: ${JSON.stringify(g)}`);
  }
  await p.setViewportSize({width:1355,height:935});await reset();await p.locator('.mentor-viewer').screenshot({path:path.join(out,'重繪地形圖-大陸.png')});
  await $('[data-expand]').click();await p.waitForFunction(()=>!!document.fullscreenElement);await reset();assert.ok(!(await geometry()).overlay);
  for(const [width,height] of [[320,568],[640,360]]){await p.setViewportSize({width,height});await reset();const tiny=await geometry();assert.ok(!tiny.clipped&&!tiny.overlay&&!tiny.collision,'fullscreen '+width+' '+JSON.stringify(tiny));}
  await p.setViewportSize({width:1355,height:935});await reset();
  await $('.mentor-reference summary').click();await $('[data-mapmode="original"]').click();await $('[data-scale="fit"]').click();assert.ok(await $('.mentor-sheet').isVisible());assert.equal(await $('.mentor-hotspots button span').first().evaluate(el=>getComputedStyle(el).visibility),'hidden');await $('[data-expand]').click();
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{throw new DOMException('not supported','NotAllowedError');};});
  await p.setViewportSize({width:390,height:844});await p.reload();await $('[data-expand]').click();await reset();assert.ok(await $('.mentor-lightbox').evaluate(d=>d.open));
  const g=await geometry();assert.ok(g.pins===17&&!g.clipped&&!g.collision&&!g.overlay);
  await $('[data-other-shore]').click();await reset();assert.equal((await geometry()).pins,4);await $('.mg-terrain').evaluate(el=>el.decode());
  await p.screenshot({path:path.join(out,'重繪地形圖-手機.png')});await p.keyboard.press('Escape');
  assert.deepEqual(errors,[]);console.log('PASS: both source-derived SVG maps; 19 teachers/21 contextual labels; 100–1000% zoom; overview text readable and separate, six viewport sizes, both fullscreen paths and original-photo fit.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
