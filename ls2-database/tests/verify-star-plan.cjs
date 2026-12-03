'use strict';
const assert=require('node:assert/strict'), path=require('node:path'), plan=require('../star-plan.js');
const base={stage:0,level:30,missing:6,late:0,reset:30,mode:'repeat',highest:30,min:[30,30,30],cap:80};
for(const [exit,stars] of [[9,0],[10,1],[19,1],[20,2],[29,2],[30,3]]){
 const scenario={...base,level:1,highest:1,missing:0,min:[exit,30,30]};
 assert.equal(plan(scenario).rows[0].gain,stars);
}
const player={...base,post:true,level:54,missing:17,late:4,min:[60,30,30],lockFirst:true,cap:100};
const route=plan(player);assert.deepEqual(route.rows.map(t=>t.exit),[60,90,90,90]);assert.deepEqual(route.rows.map(t=>t.gain),[1,6,5,5]);assert.equal(plan({...player,cap:89}),null);assert.equal(plan({...player,post:false}),null);
assert.equal(plan({...player,stage:3,level:45,missing:5}).rows[0].exit,90);
assert.deepEqual(plan(base).rows.map(r=>r.exit),[40,50,50]);
assert.equal(plan({...base,cap:49}),null);assert.equal(plan({...base,mode:'once'}),null);assert.equal(plan({...base,mode:'ten'}).cost,60);
assert.equal(plan({...base,stage:2,level:40,missing:0}).cost,0);assert.ok(plan({...base,late:5}).rows[2].gain>=5);
(async()=>{const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{for(const width of [360,1440]){const p=await b.newPage({viewport:{width,height:900}}), errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 for(const [idx,id] of ['adventurer','explorer','hero'].entries()){await p.goto((process.env.LS2_SITE||'http://127.0.0.1:8766/ls2-database/atlas-preview.html')+'#/entry/quest-'+id);assert.equal(await p.locator('.star-plan').count(),0);await p.locator('a.star-feature').click();const f=p.locator('.star-plan');await f.locator('[name=level]').waitFor();assert.ok(p.url().endsWith('/tools/star-planner?stage='+idx));
 await f.locator('.star-advanced > summary').click();await f.locator('[name=buildMode]').selectOption('manual');
 if(idx===0){await f.locator('[name=level]').fill('54');await f.locator('[name=min0]').fill('60');await f.locator('[name=lockFirst]').check();await f.locator('[name=missing]').fill('17');await f.locator('[name=late]').fill('4');await f.locator('[name=cap]').fill('100');await f.locator('[type=submit]').click();assert.deepEqual(await f.locator('.star-stages strong').allTextContents(),['60 級','90 級','90 級','90 級']);assert.match(await f.locator('.star-stages li').last().innerText(),/三轉後/);
 await f.locator('[name=lockFirst]').uncheck();for(const [k,v] of Object.entries({level:1,min0:30,missing:6,late:0,cap:80}))await f.locator('[name='+k+']').fill(String(v));}
 await f.locator('[name=deadline]').selectOption('pre');assert.equal(await f.locator('[name=stage]').inputValue(),String(idx));await f.locator('[type=submit]').click();assert.ok((await f.locator('.star-answer').innerText()).length>0);
 if(idx===0){assert.equal(await f.locator('[name=level]').inputValue(),'1');
 await f.locator('[name=level]').fill('30');await f.locator('[type=submit]').click();assert.deepEqual(await f.locator('.star-stages strong').allTextContents(),['40 級','50 級','50 級']);assert.ok(await f.locator('.star-answer').evaluate(el=>el===document.activeElement));await f.locator('[name=mode]').selectOption('once');await f.locator('[name=highest]').fill('30');await f.locator('[type=submit]').click();assert.match(await f.locator('.star-answer').innerText(),/尚差 1 星/);
 await f.locator('[data-next-cap]').click();assert.equal(await f.locator('[name=cap]').inputValue(),'90');assert.ok(await f.locator('.star-stages').isVisible());
 await f.locator('[name=mode]').selectOption('repeat');assert.ok(await f.locator('.star-answer').isHidden());
 await f.locator('[name=cap]').fill('80');await f.locator('[name=missing]').fill('17');await f.locator('[name=late]').fill('4');await f.locator('[type=submit]').click();assert.match(await f.locator('.star-answer').innerText(),/尚差 3 星/);
 await f.locator('[data-next-cap]').click();assert.deepEqual(await f.locator('.star-stages strong').allTextContents(),['90 級','90 級','90 級']);assert.deepEqual(await f.locator('.star-progress span').allTextContents(),['累計新增 6 星 · 尚欠 11 星','累計新增 12 星 · 尚欠 5 星','累計新增 17 星 · 星數達標']);}
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}assert.deepEqual(errors,[]);await p.close();console.log('PASS three stage pages and scenarios at '+width+'px');}} finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
