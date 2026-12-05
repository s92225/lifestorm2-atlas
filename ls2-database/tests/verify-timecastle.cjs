'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const route='#/maps/timecastle';
global.window=global;
require('../timecastle-data.js');
require('../timecastle-clock-data.js');
const {phases,entrances}=LS2TimeCastle;
const {dial,columns,first,rooms,within}=LS2CastleClock;
assert.deepEqual(Object.values(entrances).map(x=>x.xy),[[396,694],[1156,1263],[1126,615],[540,533]]);
assert.equal(dial.length,15);
assert.deepEqual(columns,[2,4,5,7,9,11,13,0]);
assert.ok(first.every(([,targets])=>targets.length===8));
assert.equal(first.length,8);
assert.deepEqual(first[0][1],[[9,16],[17,50],[90,16],[83,49],[10,83],[49,17],[90,83],[49,82]]);
assert.deepEqual(first.at(-1)[1],[[90,83],[49,82],[10,83],[9,16],[49,17],[90,16],[17,50],[83,49]]);
assert.deepEqual(Object.values(rooms).map(rows=>rows.flatMap(([,windows])=>windows).length),[16,12]);
assert.equal(within(14,14,0),true);
assert.equal(within(0,14,0),true);
assert.equal(within(1,14,0),false);

(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1440,height:1040}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const loc=s=>p.locator(s), info=loc('#tc-point-info'), select=loc('#tc-clock');
  const pin=(x,y)=>loc('#tc-floor-map [data-point="'+x+','+y+'"]');
  await p.goto(url+'#/maps');await loc('.world-more > summary').click();
  await p.getByRole('link',{name:'時空城轉場'}).click();
  await loc('#tc-floor-map .tc-layer-recorded path').first().waitFor({state:'attached'});
  assert.match(await loc('#tc-coverage').innerText(),/1626.*1,787.*472/);
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),18);
  assert.equal(await loc('#tc-floor-map [data-kind=flag], #tc-floor-map .tc-flag-badge').count(),6);
  assert.equal(await loc('#tc-floor-map line, #tc-floor-map polyline, #tc-floor-map [marker-end]').count(),0);
  await pin(50,25).click();assert.match(await info.innerText(),/東 50 · 南 25[\s\S]*去向未確認/);
  assert.match(await loc('#tc-coord').innerText(),/東 50 · 南 25/);
  for(const [xy,targets] of first){
   await pin(...xy).focus();await p.keyboard.press('Enter');
   for(const [i,[x,y]] of targets.entries()){
    await select.selectOption(String(columns[i]));
    assert.match(await info.innerText(),new RegExp(`舊表目的地：東 ${x} · 南 ${y}`));
   }
  }
  await pin(26,23).click();await select.selectOption('3');
  assert.match(await info.innerText(),/沒有對應欄位/);
  assert.match(await loc('#tc-entry').innerText(),/入口交界[\s\S]*叢林[\s\S]*無人小村|入口交界[\s\S]*叢林[\s\S]*無人之村/);
  await info.getByText('查看八個時段').click();
  await info.locator('[data-clock="2"]').click();
  assert.equal(await select.inputValue(),'2');
  assert.match(await info.innerText(),/東 9 · 南 16/);
  await pin(95,49).click();
  assert.match(await info.innerText(),/房間傳送時段[\s\S]*圖表未列房間的傳送去向[\s\S]*插件觸發旗標/);
  await p.getByRole('button',{name:'2F',exact:true}).click();
  assert.match(await loc('#tc-coverage').innerText(),/1627.*863.*286/);
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),4);
  assert.equal(await loc('#tc-floor-map [data-kind=flag]').count(),0);
  await pin(30,56).click();await select.selectOption('10');
  assert.match(await info.innerText(),/所選時段在圖表列出的範圍內/);
  assert.equal(await pin(30,56).getAttribute('data-window'),'within');
  await select.selectOption('9');assert.match(await info.innerText(),/實際切換點未確認/);
  assert.equal(await pin(30,56).getAttribute('data-window'),'boundary');
  await select.selectOption('4');assert.match(await info.innerText(),/不在圖表列出的範圍內/);
  await loc('[data-layer-choice=old]').click();
  assert.ok(await loc('#tc-floor-map .tc-layer-old').isVisible());
  assert.ok(await loc('#tc-floor-map .tc-layer-recorded').isHidden());
  await loc('[data-layer-choice=recorded]').click();
  assert.ok(await loc('#tc-floor-map .tc-layer-old').isHidden());
  assert.ok(await loc('#tc-floor-map .tc-layer-recorded').isVisible());
  await p.reload();assert.equal(await loc('[data-floor="2"]').getAttribute('aria-pressed'),'true');
  assert.equal(await select.inputValue(),'4');assert.equal(await loc('[data-layer-choice=recorded]').getAttribute('aria-pressed'),'true');
  assert.match(await info.innerText(),/東 30 · 南 56/);
  await loc('[data-layer-choice=mix]').click();
  for(const width of [320,390,768,1024,1440]){
   await p.setViewportSize({width,height:1040});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   if(process.env.LS2_ATLAS_QA&&[390,1440].includes(width)){
    fs.mkdirSync(process.env.LS2_ATLAS_QA,{recursive:true});
    await loc('.tc-workbench').screenshot({path:path.join(process.env.LS2_ATLAS_QA,'timecastle-2f-'+width+'.png')});
   }
  }
  // Shared legacy links still select the alternate reference, not a fabricated match to the clock above.
  await p.goto(url+route+'?phase=t05&lamp=blue&view=indoor');
  assert.equal(await loc('.tc-legacy').getAttribute('open'),'');
  assert.equal(await loc('[data-floor="1"]').getAttribute('aria-pressed'),'true');
  assert.ok(await loc('input[name=tc-phase][value=t05]').isChecked());
  assert.ok(await loc('input[name=tc-lamp][value=blue]').isChecked());
  for(const {id,ghost} of phases){
   await loc(`input[name=tc-phase][value=${id}]`).check();
   await loc(`input[name=tc-lamp][value=${ghost[1]}]`).check();
   assert.equal(await loc('#tc-result [data-gate-state]').getAttribute('data-gate-state'),'matched');
   await loc(`input[name=tc-lamp][value=${ghost[1]==='blue'?'red':'blue'}]`).check();
   assert.equal(await loc('#tc-result [data-gate-state]').getAttribute('data-gate-state'),'unknown');
   assert.doesNotMatch(await loc('#tc-result .tc-stages li').last().innerText(),/狂氣之壁/);
  }
  assert.deepEqual(errors,[]);
  // The code-only repository can open the guide even when the ignored geometry asset is absent.
  await p.route('**/assets/timecastle/reconstruction.json',r=>r.fulfill({status:404,body:''}));
  await p.goto(url+route+'?floor=2');
  await loc('#tc-coverage').getByText(/未能載入地形圖層/).waitFor();
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),4);
  await pin(57,29).click();
  assert.match(await info.innerText(),/房間傳送時段/);
  console.log('PASS: 64 timed destinations, both floor/room tables, flags without lines, three map layers, hover/pin readout, clock and floor deep links, legacy lamp logic, 320–1440px, missing-asset fallback.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
