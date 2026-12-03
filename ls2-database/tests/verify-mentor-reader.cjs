'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html',out=process.env.LS2_ATLAS_QA||process.env.LS2_QA;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1355,height:970}});p.setDefaultTimeout(5500);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));const $=s=>p.locator(s);
  for(const [page,scope] of [['home','.home-subdoors'],['quests','.rank-feature'],['maps','.world-more']]){
   await p.goto(url+'#/'+page);
   if(page==='maps')await $(scope+' > summary').click();
   await $(scope+' a[href="#/entry/quest-explorer"]').click();
   await $('#mentor-goal').selectOption('bow');assert.ok(await $('.mg-stage').isVisible());
  }
  await $('[data-mapmode="route"]').click();await $('[data-expand]').click();await p.waitForFunction(()=>document.fullscreenElement===document.querySelector('.mentor-viewer'));
  await p.waitForFunction(()=>document.querySelector('.mentor-route-port').clientHeight>innerHeight*.64);
  const rect=await $('.mentor-viewer').boundingBox();assert.equal(Math.round(rect.width),1355);assert.equal(Math.round(rect.height),970);
  const chartWidth=()=>$('.mentor-route-port svg').evaluate(el=>el.getBoundingClientRect().width);
  const before=await chartWidth();await $('[data-route-scale="plus"]').click();assert.ok(await chartWidth()>before);
  await $('[data-route-scale="fit"]').click();await $('.mentor-route-port').hover();await p.mouse.wheel(0,-180);await p.waitForFunction(w=>document.querySelector('.mentor-route-port svg').getBoundingClientRect().width>w,before);
  await $('[data-route-scale="fit"]').click();await $('#mentor-goal').selectOption('sword');
  await $('#mentor-jump').selectOption({index:0});assert.match(await $('#mentor-jump option:checked').innerText(),/^01/);
  await $('[data-bookend="end"]').click();assert.equal(await $('#mentor-jump').inputValue(),'sword');
  await $('[data-station="sword"]').focus();await p.keyboard.press('Enter');assert.match(await $('.mentor-place').innerText(),/B3 酒館/);
  await $('.mentor-check input').check();await $('[data-dismiss]').click();
  assert.equal(await $('[data-station="sword"]').getAttribute('data-done'),'true');
  await $('.mentor-reference > summary').click();await $('[data-mapmode="original"]').click();assert.ok(await $('.mentor-viewport').isVisible());
  assert.equal(await $('.mentor-hotspots [aria-pressed=true]').getAttribute('data-hot'),'sword');
  assert.ok(await $('.mentor-viewport').evaluate(v=>v.clientHeight>innerHeight*.52));
  await $('[data-expand]').click();await p.waitForFunction(()=>!document.fullscreenElement);
  await $('[data-mapmode="route"]').click();
  await $('#mentor-goal').selectOption('bow');await $('#mentor-jump').selectOption({index:0});await $('[data-expand]').click();await p.waitForFunction(()=>!!document.fullscreenElement);
  await p.screenshot({path:path.join(out,'route-full-desktop.png')});await $('[data-expand]').click();
  // Browser embeds/iOS can expose no usable Fullscreen API; exercise the rejected-promise path as well.
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{throw new DOMException('Unavailable','NotAllowedError');};});
  await p.setViewportSize({width:390,height:844});await p.reload();await $('.mentor-continue').click();await $('[data-mapmode="route"]').click();await $('[data-expand]').click();
  assert.ok(await $('.mentor-lightbox').evaluate(d=>d.open&&d.matches(':modal')));
  const mobile=await $('.mentor-lightbox').boundingBox();assert.equal(Math.round(mobile.width),390);assert.equal(Math.round(mobile.height),844);
  assert.ok(await $('.mentor-route-port').evaluate(v=>v.clientHeight>innerHeight*.53));
  await $('[data-bookend="end"]').click();await $('[data-station="bow"]').click();assert.match(await $('.mentor-place').innerText(),/釣魚人之屋/);
  await $('[data-dismiss]').click();await $('#mentor-jump').selectOption({index:0});await p.screenshot({path:path.join(out,'route-full-mobile.png')});
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.mentor-lightbox').open);
  await p.waitForFunction(()=>document.activeElement.hasAttribute('data-expand'));
  await $('[data-expand]').click();await $('.mentor-reference > summary').click();await $('[data-mapmode="original"]').click();await $('[data-expand]').click();
  assert.ok(await $('.mentor-figure').isVisible());assert.notEqual(await p.evaluate(()=>document.body.style.overflow),'hidden');
  await $('[data-expand]').click();await p.evaluate(()=>location.hash='#/quests');await p.waitForFunction(()=>!document.querySelector('.mentor-planner'));
  assert.notEqual(await p.evaluate(()=>document.body.style.overflow),'hidden');
  assert.deepEqual(errors,[]);
  console.log('PASS: home/guide/map links; native fullscreen, full-window modal fallback and Escape/focus/scroll cleanup; route and original switches, zoom, keyboard, progress, mobile station selection.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
