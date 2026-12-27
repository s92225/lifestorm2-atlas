'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const route='#/maps/timecastle';
global.window=global;
require('../timecastle-clock-data.js');
const {dial,skyOrder,sites,columns,first,rooms,roomAreas,periods,periodAt,within,firstTarget,roomTiming,nextRoomWindow}=LS2CastleClock;
assert.deepEqual(Object.values(sites).map(x=>[x.name,...x.xy]),[
 ['叢林地帶',1156,1263],['無人之村',1126,615],['魔女之島',540,533],['雪原地帶',396,694]
]);
assert.equal(dial.length,16);
// Independent reading of the two guide plates, from dawn clockwise.
const starts={1:[0,1,2,15,3,4,5,6,7,8,9,10,11,12,13,14],2:[0,1,2,3,4,5,6,8,9,11,12,14]};
const expected={
 1:'50,4 95,49 10,3 50,94 95,49 90,94 5,49 50,4 90,7 10,94 90,94 90,7 50,94 10,3 10,94 5,49'.split(' '),
 2:'3,29 57,29 30,2 57,29 3,29 30,56 57,29 30,2 30,56 3,29 30,2 30,56'.split(' ')
};
assert.deepEqual(skyOrder,starts[1]);
assert.ok(dial[2].x>dial[15].x&&dial[15].x>dial[3].x);
for(const f of [1,2]){
 const gates=(t,state,span)=>rooms[f].filter(([,times])=>roomTiming(times,t,span)===state).map(([xy])=>xy.join(',')).sort();
 assert.deepEqual(periods[f].map(p=>p.xy.join(',')),expected[f]);
 for(const [i,t] of starts[f].entries()){
  const span=periods[f][i];
  assert.equal(span.start,t);
  assert.equal(span.end,starts[f][(i+1)%starts[f].length]);
  assert.deepEqual(gates(t,'within',span),[expected[f][i]]);
  assert.deepEqual(gates(t,'boundary',span),[]);
  assert.deepEqual(gates(t,'within'),[]);
  assert.deepEqual(gates(t,'boundary'),[expected[f].at(i-1),expected[f][i]].sort());
 }
 for(const t of skyOrder){
  const i=starts[f].findLastIndex(a=>skyOrder.indexOf(a)<=skyOrder.indexOf(t));
  assert.equal(periodAt(f,t),i);
  if(!starts[f].includes(t))assert.deepEqual(gates(t,'within'),[expected[f][i]]);
 }
}
assert.deepEqual(columns,[2,4,5,7,9,11,13,0]);
assert.ok(first.every(([,targets])=>targets.length===8));
assert.equal(first.length,8);
assert.deepEqual(first[0][1],[[9,16],[17,50],[90,16],[83,49],[10,83],[49,17],[90,83],[49,82]]);
assert.deepEqual(first.at(-1)[1],[[90,83],[49,82],[10,83],[9,16],[49,17],[90,16],[17,50],[83,49]]);
assert.deepEqual(Object.values(rooms).map(rows=>rows.flatMap(([,windows])=>windows).length),[16,12]);
assert.equal(within(14,14,0),true);
assert.equal(within(0,14,0),true);
assert.equal(within(1,14,0),false);
assert.deepEqual(firstTarget(first[0][1],4),[17,50]);
assert.equal(firstTarget(first[0][1],3),null);
assert.equal(roomTiming(rooms[1][0][1],2),'boundary');
assert.equal(roomTiming(rooms[1][0][1],6),'closed');
assert.equal(roomTiming(rooms[2][2][1],10),'within');
assert.equal(roomTiming(rooms[2][2][1],9),'boundary');
assert.equal(roomTiming(rooms[2][2][1],4),'closed');
assert.deepEqual(nextRoomWindow(rooms[1][7][1],4),[5,6]);
assert.deepEqual(nextRoomWindow(rooms[2][2][1],1),[5,6]);
assert.deepEqual(nextRoomWindow(rooms[1][1][1],14),[0,1]);
const unique=rows=>[...new Set(rows.map(xy=>xy.join(',')))].sort();
assert.deepEqual(unique(roomAreas[1].map(([, ,land])=>land)),unique(first.flatMap(([,targets])=>targets)));
for(const floor of [1,2]){
 assert.deepEqual(roomAreas[floor].map(([gate])=>gate),rooms[floor].map(([gate])=>gate));
 for(const [gate,[x,y,w,h],land] of roomAreas[floor]){
  for(const [a,b] of [gate,...(land?[land]:[])])assert.ok(a>=x&&a<x+w&&b>=y&&b<y+h);
 }
}

(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1440,height:1040}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const loc=s=>p.locator(s), info=loc('#tc-point-info'), sky=loc('#tc-sky-label');
  const step=n=>loc(`[data-time-step="${n}"]`);
  const setTime=async to=>{
   if(await loc('[data-clock-mode=sky]').getAttribute('aria-pressed')==='false')await loc('[data-clock-mode=sky]').click();
   const label=await sky.innerText(),from=skyOrder.findIndex(id=>dial[id].label===label),end=skyOrder.indexOf(to);
   assert.ok(from>=0&&end>=0);
   const forward=(end-from+dial.length)%dial.length,back=(from-end+dial.length)%dial.length;
   for(let i=0;i<Math.min(forward,back);i++)await step(forward<=back?1:-1).click();
   assert.equal(await sky.innerText(),dial[to].label);
  };
  const pin=(x,y)=>loc('#tc-floor-map [data-point="'+x+','+y+'"]');
  const transfer=loc('#tc-floor-map .tc-transfer-line'),landing=loc('.tc-transfer-end'),cue=loc('#tc-map-cue');
  const roomsOverlay=loc('#tc-floor-map .tc-room-focus');
  const roomHighlight=roomsOverlay.locator('[data-selected=true]');
  const roomOverlay=xy=>roomsOverlay.locator(`[data-room="${xy}"]`);
  const style=el=>el.evaluate(node=>{
   const c=getComputedStyle(node);return {stroke:c.stroke,pattern:c.strokeDasharray};
  });
  await p.goto(url+'#/maps');
  assert.equal(await loc('.world-more').getAttribute('open'),null);
  const toolbar=loc('.world-toolbar'),castle=toolbar.getByRole('link',{name:/時空城.*樓層地圖/});
  for(const width of [320,390,1440]){
   await p.setViewportSize({width,height:1040});
   await p.evaluate(()=>document.fonts.ready);
   assert.ok(await castle.isVisible());
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   const first=await toolbar.locator('[data-region="londinia"]').boundingBox(),box=await castle.boundingBox();
   assert.ok(first&&box&&Math.abs(first.y-box.y)<1&&box.height>=44,'Time Castle remains beside the two main maps');
   if(process.env.LS2_ATLAS_QA){
    fs.mkdirSync(process.env.LS2_ATLAS_QA,{recursive:true});
    await toolbar.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'world-timecastle-'+width+'.png')});
   }
  }
  await castle.click();
  await loc('#tc-floor-map .tc-layer-recorded path').first().waitFor({state:'attached'});
  assert.equal(await loc('#tc-route, #tc-lamp, .tc-time-controls select').count(),0);
  assert.equal(await loc('.tc-clock-stepper').count(),1);
  assert.deepEqual(await loc('.tc-steps strong').allTextContents(),['樓內傳送','上二樓','上三樓']);
  assert.equal(await loc('[data-clock-mode=period]').getAttribute('aria-pressed'),'true');
  for(const f of [1,2]){
   await loc('[data-floor="'+f+'"]').click();
   await setTime(0);
   for(const t of skyOrder){
    const i=starts[f].indexOf(t);
    if(i<0){
     assert.equal(await roomsOverlay.locator('rect').getAttribute('data-room'),expected[f][periodAt(f,t)]);
     assert.equal(await loc('.tc-marker[data-window=within]').getAttribute('data-point'),expected[f][periodAt(f,t)]);
    }else{
     assert.equal(await loc('.tc-marker[data-window=within]').count(),0);
     const adjacent=[expected[f].at(i-1),expected[f][i]].sort();
     assert.deepEqual(await roomsOverlay.locator('rect[data-room-state=boundary]').evaluateAll(rs=>rs.map(r=>r.dataset.room).sort()),adjacent);
     for(const xy of adjacent){
      assert.equal(await pin(...xy.split(',')).evaluate(node=>getComputedStyle(node).fill),'rgb(245, 195, 114)');
      assert.notEqual((await style(roomOverlay(xy))).pattern,'none');
     }
    }
    await step(1).click();
   }
   await loc('[data-clock-mode=period]').click();
   for(const [i,xy] of expected[f].entries()){
    const [x,y]=xy.split(','),a=starts[f][i],b=starts[f][(i+1)%starts[f].length];
    assert.equal(await loc('#tc-period-title').textContent(),`上${f===1?'二':'三'}樓 · 第 ${i+1} / ${expected[f].length} 段`);
    assert.equal(await sky.locator('.tc-window').getAttribute('aria-label'),dial[a].label+'至'+dial[b].label);
    assert.match(await cue.textContent(),new RegExp(`東 ${x} · 南 ${y}`));
    assert.equal(await loc('.tc-marker[data-window=within]').getAttribute('data-point'),xy);
    assert.equal(await loc('#tc-picker button[data-window=within]').getAttribute('data-point'),xy);
    assert.equal(await roomsOverlay.locator('rect').getAttribute('data-room'),xy);
    assert.equal(await loc('.tc-marker[data-window=boundary]').count(),0);
    const colour=await pin(x,y).evaluate(node=>getComputedStyle(node).fill);
    assert.equal(colour,'rgb(158, 233, 199)');
    assert.deepEqual(await style(roomOverlay(xy)),{stroke:colour,pattern:'none'});
    if(i===2){
     for(const width of [320,390,768,1024,1440]){
      await p.setViewportSize({width,height:1040});
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      if(process.env.LS2_ATLAS_QA&&[390,1440].includes(width))await loc('.tc-workbench').screenshot({path:path.join(process.env.LS2_ATLAS_QA,`period-${f}-${width}.png`)});
     }
    }
    await step(1).click();
   }
   assert.equal(await loc('.tc-marker[data-window=within]').getAttribute('data-point'),expected[f][0]);
   await step(-1).click();
   await p.reload();
   await roomsOverlay.locator('rect').waitFor();
   assert.equal(await loc('.tc-marker[data-window=within]').getAttribute('data-point'),expected[f].at(-1));
   for(const [gate,times] of rooms[f]){
    await pin(...gate).focus();await p.keyboard.press('Enter');
    for(const [a] of times){
     await info.locator('[data-room-time="'+a+'"]').click();
     assert.equal(await roomHighlight.getAttribute('data-room-state'),'within');
     assert.equal(await roomHighlight.getAttribute('data-room'),gate.join(','));
     assert.equal(await pin(...gate).evaluate(node=>getComputedStyle(node).fill),'rgb(158, 233, 199)');
     assert.equal(await info.locator('[data-active=true] button').getAttribute('data-room-time'),String(a));
    }
   }
  }
  await loc('[data-floor="1"]').click();
  for(const [time,name,xy] of [[2,'叢林地帶','東 1156 · 南 1263'],[4,'無人之村','東 1126 · 南 615'],[10,'魔女之島','東 540 · 南 533'],[12,'雪原地帶','東 396 · 南 694']]){
   await setTime(time);
   assert.equal(await loc('#tc-entry .tc-entry-shot img').count(),1);
   const shot=loc('#tc-entry .tc-entry-shot img');
   assert.match(await loc('#tc-entry li').innerText(),new RegExp(name+'\\s*'+xy));
   assert.equal(await shot.getAttribute('alt'),name+'的時空城入口截圖');
   assert.ok(await shot.evaluate(async im=>{await im.decode();return im.naturalWidth===810&&im.naturalHeight===1000;}));
  }
  await setTime(2);
  assert.match(await loc('#tc-coverage').innerText(),/1626.*1,787.*472/);
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),18);
  assert.equal(await roomOverlay('10,3').getAttribute('data-room-state'),'boundary','rooms light up without picking a marker');
  assert.equal(await roomOverlay('5,49').count(),0,'inactive unselected rooms do not draw a box');
  assert.equal(await roomOverlay('10,3').getAttribute('data-selected'),'false');
  assert.equal(await loc('#tc-floor-map [data-kind=flag], #tc-floor-map .tc-flag-badge').count(),6);
  assert.equal(await loc('#tc-floor-map line, #tc-floor-map polyline, #tc-floor-map [marker-end]').count(),0);
  await pin(50,25).click();assert.match(await info.innerText(),/東 50 · 南 25[\s\S]*去向未確認/);
  assert.match(await loc('#tc-coord').innerText(),/東 50 · 南 25/);
  assert.match(await info.locator('.tc-verification').innerText(),/此處有觸發紀錄，去向未確認。/);
  assert.equal(await transfer.count(),0);
  assert.equal(await roomHighlight.count(),0);
  assert.equal(await loc('#tc-picker details').last().locator('button').count(),2);
  assert.doesNotMatch(await loc('#tc-picker details').last().textContent(),/東 65/);
  await pin(65,74).click();
  assert.match(await info.innerText(),/攻略表落點：東 83 · 南 49[\s\S]*此處有觸發紀錄/);
  for(const [xy,targets] of first){
   await pin(...xy).focus();await p.keyboard.press('Enter');
   for(const [i,[x,y]] of targets.entries()){
    await setTime(columns[i]);
    assert.match(await info.innerText(),new RegExp(`攻略表落點：東 ${x} · 南 ${y}`));
    assert.equal(await transfer.count(),1);
    assert.equal(await transfer.getAttribute('marker-end'),'url(#tc-transfer-arrow)');
    assert.equal(await landing.getAttribute('cx'),String(x+.5));
    assert.equal(await landing.getAttribute('cy'),String(y+.5));
    assert.equal(await roomHighlight.count(),1);
    const inside=await roomHighlight.evaluate((r,[a,b])=>{
     const box=r.getBBox();
     return a>box.x&&a<box.x+box.width&&b>box.y&&b<box.y+box.height;
    },[x+.5,y+.5]);
    assert.ok(inside,`floor 1 landing ${x},${y} is in the highlighted room`);
   }
  }
  const firstTable=loc('#tc-picker details').filter({hasText:'樓內傳送表'});
  await firstTable.locator('summary').click();
  await firstTable.locator('[data-point="26,23"]').click();await setTime(4);
  assert.match(await cue.innerText(),/東 26 · 南 23[\s\S]*東 17 · 南 50[\s\S]*同房上樓點：東 5 · 南 49/);
  assert.match(await loc('#tc-coord').innerText(),/東 26 · 南 23/);
  assert.equal(await roomHighlight.getAttribute('data-room'),'5,49');
  assert.equal(await roomHighlight.getAttribute('data-room-state'),'closed','landing room also shows the gate timing');
  assert.match(await info.innerText(),/落點房間的上樓點[\s\S]*時段不符[\s\S]*太陽快從左側消失[\s\S]*日光轉金/);
  assert.match(await loc('.tc-map-key').textContent(),/非步行路線/);
  assert.equal(await pin(95,49).getAttribute('data-window'),'boundary');
  assert.equal(await pin(10,3).getAttribute('data-window'),'closed');
  if(process.env.LS2_ATLAS_QA){
   fs.mkdirSync(process.env.LS2_ATLAS_QA,{recursive:true});
   for(const width of [390,1440]){
    await p.setViewportSize({width,height:1040});
    await loc('.tc-workbench').screenshot({path:path.join(process.env.LS2_ATLAS_QA,'timecastle-jump-'+width+'.png')});
   }
  }
  await info.locator('[data-room-time="5"]').click();
  assert.equal(await sky.locator('.tc-window').getAttribute('aria-label'),dial[5].label+'至'+dial[6].label);
  assert.equal(await pin(5,49).getAttribute('aria-pressed'),'true','preview locks onto the room gate, not a remapped first-stage destination');
  assert.equal(await roomHighlight.getAttribute('data-room'),'5,49');
  assert.equal(await roomHighlight.getAttribute('data-room-state'),'within');
  assert.equal(await transfer.count(),0);
  assert.equal(await info.locator('[data-room-time="5"]').evaluate(el=>el===document.activeElement),true);
  await loc('[data-clock-mode=sky]').click();
  assert.equal(await sky.innerText(),dial[5].label);
  assert.equal(await roomHighlight.getAttribute('data-room-state'),'boundary');
  await firstTable.locator('[data-point="26,23"]').click();
  await setTime(4);
  await info.getByRole('button',{name:/查看同房上樓點/}).click();
  assert.equal(await pin(5,49).getAttribute('aria-pressed'),'true');
  assert.match(await cue.innerText(),/等到「太陽快從左側消失」至「日光轉金」/);
  await firstTable.locator('[data-point="26,23"]').click();await setTime(3);
  assert.equal(await loc('#tc-entry .tc-entry-shot').count(),2);
  assert.match(await info.innerText(),/未列在第一層傳送表中/);
  assert.equal(await transfer.count(),0);
  assert.equal(await roomHighlight.count(),0);
  assert.match(await loc('#tc-entry').innerText(),/入口交界[\s\S]*叢林地帶[\s\S]*無人之村/);
  await info.getByText('查看八個時段').click();
  await info.locator('[data-clock="2"]').click();
  assert.equal(await sky.innerText(),dial[2].label);
  assert.equal(await info.locator('[data-clock="2"]').getAttribute('aria-current'),'true');
  assert.match(await info.innerText(),/東 9 · 南 16/);
  const gateTable=loc('#tc-picker details').filter({hasText:'房間傳送表'});
  await gateTable.locator('summary').click();
  await gateTable.locator('[data-point="95,49"]').click();
  assert.match(await info.innerText(),/第二段 · 上二樓[\s\S]*上二樓的正確時段[\s\S]*圖表未列出二樓的落點座標/);
  assert.equal(await transfer.count(),0,'no invented walking line or cross-floor link');
  assert.equal(await roomHighlight.getAttribute('data-room'),'95,49');
  await setTime(10);
  assert.match(await cue.innerText(),/會傳到監獄/);
  assert.match(await info.innerText(),/時段不符，使用這個點會傳到監獄/);
  assert.equal(await roomHighlight.getAttribute('data-room-state'),'closed');
  await p.getByRole('button',{name:'2F',exact:true}).click();
  assert.match(await loc('#tc-coverage').innerText(),/1627.*863.*286/);
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),4);
  assert.equal(await loc('#tc-floor-map [data-kind=flag]').count(),0);
  assert.equal(await roomHighlight.count(),0,'changing floors clears the previous room');
  assert.equal(await roomOverlay('30,56').getAttribute('data-room-state'),'within');
  assert.equal(await roomOverlay('3,29').count(),0);
  const openStyle=await style(roomOverlay('30,56'));
  assert.equal(openStyle.pattern,'none');
  await step(1).click(); // Moon centred: west and south are now on the interval boundary.
  assert.equal(await sky.innerText(),dial[11].label);
  assert.equal(await roomOverlay('3,29').getAttribute('data-room-state'),'boundary');
  const edgeStyle=await style(roomOverlay('30,56'));
  assert.notEqual(edgeStyle.pattern,openStyle.pattern);
  assert.notEqual(edgeStyle.stroke,openStyle.stroke);
  await step(-1).click();
  assert.equal(await roomOverlay('3,29').count(),0);
  assert.deepEqual(await style(roomOverlay('30,56')),openStyle);
  await gateTable.locator('summary').click();
  await gateTable.locator('[data-point="30,56"]').click();
  await info.locator('[data-room-time="9"]').click();
  assert.equal(await roomHighlight.getAttribute('data-room-state'),'within');
  await loc('[data-clock-mode=sky]').click();
  assert.equal(await sky.innerText(),dial[9].label);
  assert.equal(await roomHighlight.getAttribute('data-room-state'),'boundary');
  await setTime(10);
  assert.match(await info.innerText(),/第三段 · 上三樓[\s\S]*時段符合，這個點通往三樓/);
  assert.equal(await transfer.count(),0);
  assert.equal(await pin(30,56).getAttribute('data-window'),'within');
  assert.equal(await roomHighlight.getAttribute('data-room'),'30,56');
  assert.deepEqual(await style(roomHighlight),openStyle);
  await setTime(9);assert.match(await info.innerText(),/實際切換點未確認/);
  assert.equal(await pin(30,56).getAttribute('data-window'),'boundary');
  await setTime(4);assert.match(await info.innerText(),/時段不符，使用這個點會傳到監獄/);
  assert.equal(await roomHighlight.getAttribute('data-room-state'),'closed');
  const closedStyle=await style(roomHighlight);
  assert.notEqual(closedStyle.stroke,edgeStyle.stroke);
  assert.notEqual(closedStyle.pattern,edgeStyle.pattern);
  await loc('[data-layer-choice=old]').click();
  assert.ok(await loc('#tc-floor-map .tc-layer-old').isVisible());
  assert.ok(await loc('#tc-floor-map .tc-layer-recorded').isHidden());
  await loc('[data-layer-choice=recorded]').click();
  assert.ok(await loc('#tc-floor-map .tc-layer-old').isHidden());
  assert.ok(await loc('#tc-floor-map .tc-layer-recorded').isVisible());
  await p.reload();assert.equal(await loc('[data-floor="2"]').getAttribute('aria-pressed'),'true');
  assert.equal(await sky.innerText(),dial[4].label);assert.equal(await loc('[data-layer-choice=recorded]').getAttribute('aria-pressed'),'true');
  assert.match(await info.innerText(),/東 30 · 南 56/);
  await roomHighlight.waitFor({state:'visible'});
  await loc('[data-layer-choice=mix]').click();
  await pin(57,29).click();await setTime(1);
  assert.equal(await info.locator('.tc-verification').count(),0);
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
  // Legacy bookmarks still open the intended map view, ignoring unrelated guide parameters.
  await p.goto(url+route+'?floor=2&time=14&layer=mix&point=57%2C29&guide=directions&phase=t03&lamp=red');
  await loc('#tc-floor-map .tc-layer-recorded path').first().waitFor({state:'attached'});
  assert.equal(await loc('[data-floor="2"]').getAttribute('aria-pressed'),'true');
  assert.equal(await loc('[data-layer-choice="mix"]').getAttribute('aria-pressed'),'true');
  assert.equal(await sky.innerText(),dial[14].label);
  assert.match(await info.innerText(),/東 57 · 南 29/);
  assert.equal(await loc('#tc-entry .tc-entry-shot img').count(),2);
  assert.match(await loc('#tc-entry').innerText(),/雪原地帶[\s\S]*叢林地帶/);
  assert.equal(await loc('#tc-route, #tc-lamp').count(),0);
  await step(1).press('ArrowRight');
  assert.equal(await sky.innerText(),dial[0].label);
  assert.equal(await step(1).evaluate(el=>el===document.activeElement),true);
  const query=new URLSearchParams(new URL(p.url()).hash.split('?')[1]);
  assert.deepEqual(Object.fromEntries(query),{floor:'2',time:'0',layer:'mix',point:'57,29'});
  const allEntrances=loc('.tc-entrance-reference');
  await allEntrances.locator('summary').click();
  assert.equal(await allEntrances.locator('dt:visible').count(),4);
  await loc('.tc-sources > summary').click();
  assert.doesNotMatch(await loc('#atlas-subpage').textContent(),/插件|紅燈|藍燈|燈色|狂氣之壁|命珠之間/);
  await loc('.tc-sources details summary').click();
  const archive=await loc('.tc-archive img').all();
  assert.equal(archive.length,2);
  for(const img of archive){
   assert.ok(await img.evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
  }
  assert.equal(await loc('.tc-reference details').count(),2,'only source notes and the nested archived art remain below the map');
  assert.deepEqual(errors,[]);
  // The code-only repository can open the guide even when the ignored geometry asset is absent.
  await p.route(/assets\/timecastle\/(reconstruction\.json|entrances-guide\.png)$/,r=>r.fulfill({status:404,body:''}));
  await p.goto(url+route+'?floor=2');
  await loc('#tc-coverage').getByText(/未能載入地形圖層/).waitFor();
  await loc('#tc-entry .tc-entry-shot').waitFor({state:'hidden'});
  assert.match(await loc('#tc-entry').innerText(),/叢林/);
  assert.equal(await loc('#tc-floor-map .tc-marker').count(),4);
  await pin(57,29).click();
  assert.match(await info.innerText(),/上三樓的正確時段/);
  assert.equal(await roomsOverlay.locator('rect').count(),0,'unavailable terrain must not suggest a room footprint');
  console.log('PASS: 16 + 12 periods and previews, wrap, boundary lights, 64 mapped landings, map layers, legacy bookmarks and 320–1440px layouts.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
