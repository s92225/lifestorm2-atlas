'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const out=process.env.LS2_ATLAS_QA||process.env.LS2_QA;
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1355,height:1080}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await p.goto(base+'#/entry/quest-explorer');await p.locator('#mentor-goal').selectOption('bow');const $=s=>p.locator(s),goal=$('#mentor-goal'),details=$('.mentor-index');
  await goal.waitFor();const info=async()=>{if(!await $('.mentor-sheet').isVisible())await $('[data-info]').click();};
  const dismiss=async()=>{if(await $('[data-dismiss]').isVisible())await $('[data-dismiss]').click();};
  assert.ok(await $('.mg-stage').isVisible());await $('[data-mapmode="route"]').click();
  assert.ok(await $('.mentor-route-port').isVisible());assert.ok(!await $('.mentor-figure').isVisible());
  await p.screenshot({path:path.join(out,'mentor-desktop.png')});
  const options=await goal.locator('option:not([value=""])').evaluateAll(nodes=>nodes.map(n=>[n.value,n.label]));
  assert.equal(options.length,19);
  await details.locator('summary').click();
  for(const [id,skill] of options){
   await goal.selectOption(id);await info();
   const rows=await $('.mentor-legs [data-stop]').evaluateAll(bs=>bs.map(b=>b.dataset.stop));
   assert.equal(rows.length,19);assert.equal(new Set(rows).size,19);assert.equal(rows.at(-1),id);
   assert.equal(Math.abs(rows.indexOf('heal')-rows.indexOf('fire')),1,'keep the Habu villages together: '+id);
   if(id==='heal'||id==='fire'){
    const tail=['wand',id==='heal'?'fire':'heal',id];
    assert.deepEqual(rows.slice(-3),tail);
    await $('[data-mapmode="terrain"]').click();
    for(const [j,station] of tail.entries())assert.equal(await $('[data-geo-pin="'+station+'"] b').innerText(),String(17+j));
    await $('.mentor-reference > summary').click();await $('[data-mapmode="original"]').click();
    for(const [j,station] of tail.entries())assert.equal(await $('[data-hot="'+station+'"] span').textContent(),String(17+j));
    await $('[data-mapmode="route"]').click();await info();
   }
   assert.deepEqual(await $('.mr-stop').evaluateAll(ns=>ns.map(n=>n.dataset.station)),rows);
   assert.equal(await $('.mentor-identity h3').innerText(),skill);
   assert.match(await $('.mentor-stationhead').innerText(),/19 \/ 19/);
   assert.equal(await $('.mentor-hotspots [aria-pressed=true]').getAttribute('data-hot'),id);
   assert.ok(await $('.mentor-portraits img').evaluateAll(ims=>Promise.all(ims.map(im=>im.decode().then(()=>im.naturalWidth>0))).then(xs=>xs.every(Boolean))));
   await $('[data-resume]').click();assert.equal(await $('.mentor-stationhead b').innerText(),'01');
  }
  await dismiss();await details.locator('summary').click();await $('.mentor-reference > summary').click();await $('[data-mapmode="original"]').click();
  const visited=new Set();
  for(const [key,n] of [['island',4],['mainland',17]]){
   await $('[data-plate="'+key+'"]').click();await $('[data-scale="fit"]').click();
   const hits=await $('.mentor-hotspots button').evaluateAll(bs=>bs.map(b=>b.dataset.hot));
   assert.equal(hits.length,n);assert.equal(await $('.mentor-map-img').evaluate(im=>im.decode().then(()=>im.naturalWidth)),key==='island'?454:595);
   for(const id of hits){
    await dismiss();
    await $('[data-hot="'+id+'"]').click();
    assert.equal(await $('.mentor-identity h3').innerText(),options.find(o=>o[0]===id)[1]);visited.add(id);
   }
  }
  assert.equal(visited.size,19);
  await goal.selectOption('thunder');await info();await $('.mentor-variants summary').click();
  assert.match(await $('.mentor-variants').innerText(),/1109/);assert.match(await $('.mentor-variants').innerText(),/1110/);assert.match(await $('.mentor-variants').innerText(),/1068/);
  await dismiss();const w=()=>$('.mentor-canvas').evaluate(n=>n.clientWidth);
  await $('[data-scale="fit"]').click();const fit=await w();
  await $('.mentor-viewport').hover();await p.mouse.wheel(0,-150);await p.waitForFunction(v=>document.querySelector('.mentor-canvas').clientWidth>v,fit);
  await $('[data-scale="fit"]').click();assert.equal(await w(),fit);
  await goal.selectOption('bow');await info();await $('[data-resume]').click();await $('.mentor-check input').check();
  assert.match(await $('.mentor-count').innerText(),/1 \/ 19/);
  await p.reload();await $('.mentor-continue').click();await info();assert.ok(await $('.mentor-check input').isChecked());assert.equal(await goal.inputValue(),'bow');
  await $('[data-end]').click();await $('[data-resume]').click();assert.equal(await $('.mentor-stationhead b').innerText(),'02');
  await goal.selectOption('sword');await info();await $('.mentor-floor').click();await p.waitForURL(/#\/maps\/b3$/);assert.equal(await $('#mentor-planner').count(),0);
  await p.goBack();await $('.mentor-continue').click();await goal.waitFor();assert.equal(await goal.inputValue(),'sword');
  await goal.selectOption('ferry');await info();assert.match(await $('.mentor-place').innerText(),/船上.*沒有固定陸地座標/s);
  await goal.selectOption('mage');await info();assert.match(await $('.mentor-tip').innerText(),/無法從初始島步行/);await dismiss();
  for(const width of [320,390,768,1355]){
   await p.setViewportSize({width,height:844});
   await dismiss();await details.locator('summary').click();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'index overflow '+width);
   await details.locator('[data-stop="ice"]').click();await $('.mentor-variants summary').click();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'evidence overflow '+width);
   await dismiss();await details.locator('summary').click();
   if(width===390){await goal.selectOption('bow');await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:path.join(out,'mentor-mobile.png'),fullPage:true});}
  }
  await p.goto(base+'#/entry/quest-explorer');await p.locator('#mentor-goal').selectOption('bow');await goal.selectOption('monk');await $('.mentor-reference > summary').click();await $('[data-mapmode="original"]').click();
  await $('[data-hot="monk"]').focus();await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.hot),'monk');assert.equal(await $('.mentor-identity h3').innerText(),'武鬥家');
  assert.deepEqual(errors,[]);
  console.log('PASS: 19 distinct finish choices and routes; all 21 printed frames across both original maps open the correct 19 mentors; sprites, wheel zoom, itinerary resume, evidence, saved progress, B3/back, keyboard and 320–1355px layout. No external requests required.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
