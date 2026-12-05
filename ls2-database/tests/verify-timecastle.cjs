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
  const loc=s=>p.locator(s), info=loc('#tc-point-info'), sky=loc('#tc-sky-label');
  const step=n=>loc(`[data-time-step="${n}"]`);
  const seek=async(items,id)=>{
   const label=await sky.innerText();
   const from=items.findIndex(item=>item.label===label), to=items.findIndex(item=>item.id===id);
   assert.ok(from>=0&&to>=0);
   const forward=(to-from+items.length)%items.length, back=(from-to+items.length)%items.length;
   for(let i=0;i<Math.min(forward,back);i++)await step(forward<=back?1:-1).click();
   assert.equal(await sky.innerText(),items[to].label);
  };
  const setTime=n=>seek(dial,n);
  const pin=(x,y)=>loc('#tc-floor-map [data-point="'+x+','+y+'"]');
  await p.goto(url+'#/maps');await loc('.world-more > summary').click();
  await p.getByRole('link',{name:'時空城轉場'}).click();
  await loc('#tc-floor-map .tc-layer-recorded path').first().waitFor({state:'attached'});
  assert.ok(await loc('#tc-lamp').isHidden());
  assert.equal(await loc('.tc-time-controls select:visible').count(),0);
  assert.match(await loc('#tc-coverage').innerText(),/1626.*1,787.*472/);
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),18);
  assert.equal(await loc('#tc-floor-map [data-kind=flag], #tc-floor-map .tc-flag-badge').count(),6);
  assert.equal(await loc('#tc-floor-map line, #tc-floor-map polyline, #tc-floor-map [marker-end]').count(),0);
  await pin(50,25).click();assert.match(await info.innerText(),/東 50 · 南 25[\s\S]*去向未確認/);
  assert.match(await loc('#tc-coord').innerText(),/東 50 · 南 25/);
  assert.match(await info.locator('.tc-verification').innerText(),/現行去向未確認。此處有觸發紀錄。/);
  assert.equal(await loc('#tc-picker details').last().locator('button').count(),2);
  assert.doesNotMatch(await loc('#tc-picker details').last().textContent(),/東 65/);
  await pin(65,74).click();
  assert.match(await info.innerText(),/現行去向未確認。此處有觸發紀錄。[\s\S]*舊表目的地：東 83 · 南 49/);
  for(const [xy,targets] of first){
   await pin(...xy).focus();await p.keyboard.press('Enter');
   assert.match(await info.locator('.tc-verification').innerText(),/^現行去向未確認。/);
   for(const [i,[x,y]] of targets.entries()){
    await setTime(columns[i]);
    assert.match(await info.innerText(),new RegExp(`舊表目的地：東 ${x} · 南 ${y}`));
   }
  }
  await pin(26,23).click();await setTime(3);
  assert.match(await info.innerText(),/沒有對應欄位/);
  assert.match(await loc('#tc-entry').innerText(),/入口交界[\s\S]*叢林[\s\S]*無人小村|入口交界[\s\S]*叢林[\s\S]*無人之村/);
  await info.getByText('查看八個時段').click();
  await info.locator('[data-clock="2"]').click();
  assert.equal(await sky.innerText(),dial[2].label);
  assert.match(await info.innerText(),/東 9 · 南 16/);
  await pin(95,49).click();
  assert.match(await info.innerText(),/現行去向未確認。此處有觸發紀錄。[\s\S]*房間傳送時段[\s\S]*圖表未列房間的傳送去向/);
  await p.getByRole('button',{name:'2F',exact:true}).click();
  assert.match(await loc('#tc-coverage').innerText(),/1627.*863.*286/);
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),4);
  assert.equal(await loc('#tc-floor-map [data-kind=flag]').count(),0);
  await pin(30,56).click();await setTime(10);
  assert.match(await info.innerText(),/所選時段在圖表列出的範圍內/);
  assert.equal(await pin(30,56).getAttribute('data-window'),'within');
  await setTime(9);assert.match(await info.innerText(),/實際切換點未確認/);
  assert.equal(await pin(30,56).getAttribute('data-window'),'boundary');
  await setTime(4);assert.match(await info.innerText(),/不在圖表列出的範圍內/);
  await loc('[data-layer-choice=old]').click();
  assert.ok(await loc('#tc-floor-map .tc-layer-old').isVisible());
  assert.ok(await loc('#tc-floor-map .tc-layer-recorded').isHidden());
  await loc('[data-layer-choice=recorded]').click();
  assert.ok(await loc('#tc-floor-map .tc-layer-old').isHidden());
  assert.ok(await loc('#tc-floor-map .tc-layer-recorded').isVisible());
  await p.reload();assert.equal(await loc('[data-floor="2"]').getAttribute('aria-pressed'),'true');
  assert.equal(await sky.innerText(),dial[4].label);assert.equal(await loc('[data-layer-choice=recorded]').getAttribute('aria-pressed'),'true');
  assert.match(await info.innerText(),/東 30 · 南 56/);
  await loc('[data-layer-choice=mix]').click();
  await pin(57,29).click();await setTime(1);
  assert.doesNotMatch(await info.locator('.tc-verification').innerText(),/觸發紀錄/);
  for(const width of [320,390,768,1024,1440]){
   await p.setViewportSize({width,height:1040});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   const aligned=await info.locator('.tc-window').evaluateAll(windows=>windows.map(row=>{
    const [a,arrow,b]=row.children;
    const box=el=>el.getBoundingClientRect(),x=el=>box(el).x,y=el=>box(el).y+box(el).height/2;
    return {columns:[x(a.firstElementChild),x(arrow),x(b.firstElementChild)],centres:[y(a.firstElementChild),y(arrow),y(b.firstElementChild)]};
   }));
   assert.equal(aligned.length,3);
   for(const row of aligned){
    assert.deepEqual(row.columns,aligned[0].columns);
    assert.ok(Math.max(...row.centres)-Math.min(...row.centres)<=1,'clock icons and arrow share a centre line');
   }
   if(process.env.LS2_ATLAS_QA&&[390,1440].includes(width)){
    fs.mkdirSync(process.env.LS2_ATLAS_QA,{recursive:true});
    await loc('.tc-workbench').screenshot({path:path.join(process.env.LS2_ATLAS_QA,'timecastle-2f-'+width+'.png')});
   }
  }
  // Shared legacy links still select the alternate reference, not a fabricated match to the clock above.
  await p.goto(url+route+'?phase=t05&lamp=blue&view=indoor');
  assert.equal(await loc('[data-guide=directions]').getAttribute('aria-pressed'),'true');
  assert.equal(await loc('.tc-time-controls select:visible').count(),1);
  assert.ok(await p.getByRole('button',{name:'上一個天空圖樣'}).isVisible());
  assert.equal(await loc('[data-floor="1"]').getAttribute('aria-pressed'),'true');
  assert.equal(await sky.innerText(),phases[4].label);
  assert.equal(await loc('#tc-lamp').inputValue(),'blue');
  await step(-1).press('ArrowLeft');
  assert.equal(await sky.innerText(),phases[3].label);
  assert.match(await loc('#tc-entry').innerText(),/叢林/);
  assert.equal(await loc('#tc-lamp').inputValue(),'blue');
  assert.equal(await step(-1).evaluate(el=>el===document.activeElement),true);
  assert.equal(await loc('#tc-entry').count(),1);
  assert.equal(await loc('.tc-stages').getByText('大地圖入口',{exact:true}).count(),0);
  const allEntrances=loc('.tc-entrance-reference');
  await allEntrances.locator('summary').click();
  assert.equal(await allEntrances.locator('dt:visible').count(),4);
  for(const {id,ghost} of phases){
   await seek(phases,id);
   await loc('#tc-lamp').selectOption(ghost[1]);
   assert.equal(await loc('#tc-result [data-gate-state]').getAttribute('data-gate-state'),'matched');
   await loc('#tc-lamp').selectOption(ghost[1]==='blue'?'red':'blue');
   assert.equal(await loc('#tc-result [data-gate-state]').getAttribute('data-gate-state'),'unknown');
   assert.doesNotMatch(await loc('#tc-result .tc-stages li').last().innerText(),/狂氣之壁/);
  }
  await step(1).click();
  assert.equal(await sky.innerText(),phases[0].label);
  assert.equal(new URLSearchParams(p.url().split('?').at(-1)).get('phase'),phases[0].id);
  await step(-1).click();
  assert.equal(await sky.innerText(),phases.at(-1).label);
  for(const width of [320,390,1440]){
   await p.setViewportSize({width,height:1040});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   if(process.env.LS2_ATLAS_QA&&width===390)await loc('.tc-timebar').screenshot({path:path.join(process.env.LS2_ATLAS_QA,'sky-stepper-mobile.png')});
  }
  await loc('[data-guide=coordinates]').click();
  assert.equal(await sky.innerText(),dial[2].label);
  assert.equal(await allEntrances.count(),1);
  assert.ok(await allEntrances.locator('dt').first().isVisible());
  assert.ok(await loc('#tc-result').isHidden());
  await loc('[data-guide=directions]').click();await p.reload();
  assert.ok(await loc('#tc-result').isVisible());
  await pin(65,74).click();
  assert.ok(await loc('#tc-result').isHidden());
  assert.match(await info.innerText(),/東 65 · 南 74/);
  await loc('.tc-sources > summary').click();
  assert.doesNotMatch(await loc('#atlas-subpage').textContent(),/插件/);
  assert.equal(await loc('.tc-reference details').count(),2,'only source notes and the nested archived art remain below the map');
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
