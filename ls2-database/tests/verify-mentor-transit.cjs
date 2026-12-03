'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=(process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html')+'#/entry/quest-explorer';
const tail={cleric:'flame cleric',flame:'cleric flame',sight:'chest spear dodge sight',chest:'dodge spear chest',dodge:'spear dodge',spear:'dodge spear',bow:'thunder axe bow',axe:'bow thunder axe',thunder:'bow axe thunder',merchant:'identify merchant',identify:'merchant identify',mage:'ice mage',ice:'mage ice',heal:'wand fire heal',fire:'wand heal fire',wand:'fire heal wand',monk:'ferry sword monk',sword:'ferry monk sword',ferry:'monk sword ferry'};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await browser.newPage({viewport:{width:1355,height:970}}),errors=[],audit=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  const $=q=>p.locator(q),pick=(q,v)=>$(q).selectOption(v);
  await p.goto(url);await p.locator('#mentor-goal').selectOption('bow');await $('.mentor-index summary').click();await $('[data-mapmode="route"]').click();
  await pick('#mentor-feathers','0'); // These route fixtures describe travel without feathers.
  await pick('#mentor-goal','ferry');await pick('#mentor-arrival','night');
  assert.deepEqual((await $('.mr-stop').evaluateAll(bs=>bs.map(b=>b.dataset.station))).slice(-3),['sword','monk','ferry']);
  for(const time of ['day','night']){
   await pick('#mentor-arrival',time);
   for(const [goal,expected] of Object.entries(tail)){
    await pick('#mentor-goal',goal);
    const rows=await $('.mentor-legs [data-stop]').evaluateAll(bs=>bs.map(b=>b.dataset.stop));
    const end=(goal==='ferry'&&time==='night'?'sword monk ferry':expected).split(' ');
    assert.deepEqual(rows.slice(-end.length),end,goal+' '+time);assert.equal(rows.length,19);assert.equal(new Set(rows).size,19);
    for(const [a,b] of [['cleric','flame'],['dodge','spear'],['mage','ice'],['merchant','identify'],['heal','fire']])assert.equal(Math.abs(rows.indexOf(a)-rows.indexOf(b)),1,[goal,a,b].join(':'));
    const region=rows.filter(x=>['monk','ferry','sword'].includes(x)),first=rows.indexOf(region[0]);
    assert.deepEqual(rows.slice(first,first+3),region);
    assert.deepEqual(region,goal==='sword'?['ferry','monk','sword']:goal==='monk'?['ferry','sword','monk']:time==='day'?['monk','sword','ferry']:['sword','monk','ferry']);
    assert.deepEqual(await $('.mr-stop').evaluateAll(bs=>bs.map(b=>b.dataset.station)),rows);
    audit.push({arrival:time,goal,order:rows});
   }
  }
  await pick('#mentor-goal','ferry');await $('[data-mapmode="terrain"]').click();
  assert.match(await $('.mentor-leg-reading').innerText(),/十八位/);await $('.mentor-check input').check();
  await $('[data-transport]').click();const reader=$('.mg-transit-reader');assert.ok(await reader.isVisible());assert.ok(!await $('.mentor-sheet').isVisible());
  await pick('.mg-transit-reader select','ruine');assert.match(await reader.innerText(),/585.*498/);assert.equal(await $('[data-link-pin^="ruine:"]').count(),1);assert.match(await reader.innerText(),/抵達位置未確認/);
  await $('[data-link-pin="hut:0"]').click();assert.match(await reader.innerText(),/去程入口還是回程位置，尚未確認/);await $('[data-link-side="1"]').click();
  assert.equal(await $('[data-geo-region="island"]').getAttribute('aria-pressed'),'true');assert.ok(await $('[data-link-pin="hut:1"]').isVisible());
  await pick('.mg-transit-reader select','maze');assert.equal(await $('[data-link-side="1"]').count(),0);assert.match(await reader.innerText(),/完成大迷路後可單向/);
  assert.match(await reader.innerText(),/可使用單向傳送上島，回程乘船/);
  for(const id of ['ferry','capital','desert','snow','temple']){
   await pick('.mg-transit-reader select',id);await $('[data-link-side="1"]').click();assert.equal(await $('[data-link-pin="'+id+':1"]').getAttribute('aria-pressed'),'true');
   assert.ok((await $('.mg-link-refs a').count())>=2);
  }
  await $('.mg-back').click();assert.equal(await $('#mentor-jump').inputValue(),'ferry');assert.ok(await $('.mentor-check input').isChecked());
  assert.equal(await $('.mg-pin:visible').count(),4);const out=process.env.LS2_ATLAS_QA||process.env.LS2_QA;
  await pick('#mentor-goal','sword');await $('[data-transport]').click();await pick('.mg-transit-reader select','maze');
  assert.match(await reader.innerText(),/不能以傳送代替去程/);await $('.mg-back').click();
  assert.ok((await p.request.get(await $('.mentor-index a[download]').evaluate(a=>a.href))).ok());
  await p.goto(url+'?goal=ice&station=ice&connection=ruine');await reader.waitFor();
  await $('.mentor-viewer').scrollIntoViewIfNeeded();await $('.mentor-viewer').screenshot({path:path.join(out,'transit-desktop.png')});
  for(const [width,height] of [[320,640],[390,844],[844,390]]){
   await p.setViewportSize({width,height});await $('[data-expand]').click();await p.waitForFunction(()=>document.querySelector('.mentor-viewer').classList.contains('is-expanded'));
   await pick('.mg-transit-reader select','ferry');await $('[data-link-side="1"]').click();
   assert.ok(await $('[data-link-pin="ferry:1"]').isVisible());assert.ok(await reader.isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.ok((await $('.mg-stage').boundingBox()).height>80);
   if(width===390)await p.screenshot({path:path.join(out,'transit-mobile.png')});
   await $('[data-expand]').click();await p.waitForFunction(()=>!document.querySelector('.mentor-viewer').classList.contains('is-expanded'));
  }
  fs.writeFileSync(path.join(out,'itineraries.json'),JSON.stringify(audit,null,2)+'\n');
  assert.deepEqual(errors,[]);console.log('PASS: 19 goals × 2 island arrival windows, fixed final mentor, local pairings, outbound/return crossing, chart/list agreement; 8 source-linked connections, missing/disputed endpoints, cross-map selection, preserved visits, local deep link and phone/fullscreen.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
