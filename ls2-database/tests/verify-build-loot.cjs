'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{
for(const width of [360,1440]){const p=await b.newPage({viewport:{width,height:900}}), errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
const go=async hash=>p.goto('http://127.0.0.1:8766/ls2-database/atlas-preview.html#/'+hash);
await go('entry/quest-adventurer');await p.locator('a.star-feature').click();const f=p.locator('.star-plan');for(const [i,key] of ['sight','cleric','bow','heal'].entries())await f.locator('[name=pick'+i+']').selectOption(key);
assert.equal(await f.locator('[name=pick3] option[value=sight]').evaluate(o=>o.disabled),true);
assert.equal(await f.locator('[name=level]').inputValue(),'1');
assert.deepEqual(await Promise.all([0,1,2,3].map(i=>f.locator('[name=now'+i+']').inputValue())),['1','1','1','0']);
assert.equal(await f.locator('[name=free]').inputValue(),'0');
for(let i=0;i<4;i++)await f.locator('[data-star-for=goal'+i+'][value="'+(i===0?'4':i===3?'0':'1')+'"]').check();
assert.match(await f.locator('[data-budget]').innerText(),/尚欠 3 星/);
await f.locator('[type=submit]').click();assert.match(await f.locator('.star-stages li').first().innerText(),/30 級[\s\S]*本段 ＋3 星/);
await f.locator('[name=level]').fill('50');
for(let i=0;i<4;i++)await f.locator('[data-star-for=goal'+i+']').last().check();
for(const [i,v] of [3,3,6,0].entries())if(i!==3)await f.locator('[data-star-for=now'+i+'][value="'+v+'"]').check();
await f.locator('[data-star-for=goal3][value="2"]').check();await f.locator('[name=free]').fill('1');
assert.match(await f.locator('[data-budget]').innerText(),/6 星 · 二轉後至少 2 星/);await f.locator('[type=submit]').click();assert.match(await f.locator('.star-answer').innerText(),/建議練級路線/);
assert.match(await f.locator('[data-teacher] a').getAttribute('href'),/goal=heal/);
await go('catalogue/equipment?family=armor');await p.locator('#records').waitFor();assert.equal(await p.locator('[data-family=armor]').count(),0);await p.locator('[data-family=shield]').click();assert.equal(await p.locator('[data-family=shield]').getAttribute('aria-pressed'),'true');
const n=await p.evaluate(()=>{const a=LS2.records.filter(r=>r.armor),m=LS2.records.filter(r=>r.loot?.length),ids=new Map(LS2.records.map(r=>[r.id,r]));if(m.some(r=>r.loot.some(id=>!ids.get(id)?.droppedBy?.includes(r.id))))throw Error('broken reverse');return [a.length,m.length,m.reduce((sum,r)=>sum+r.loot.length,0)]});assert.equal(n[0],217);assert.ok(n[1]>=50);
assert.ok((await p.locator('#records').innerText()).includes('防具'));await go('catalogue/monsters?q='+encodeURIComponent('賢者之鎧'));await p.locator('.loot-index').waitFor();assert.equal(await p.locator('#inspector h2').innerText(),'黑龍');await p.locator('.loot-index a').filter({hasText:'賢者之鎧'}).click();
assert.equal(await p.locator('#inspector h2').innerText(),'賢者之鎧');await p.locator('.loot-index a').filter({hasText:'黑龍'}).click();assert.equal(await p.locator('#inspector h2').innerText(),'黑龍');for(const id of ['gold-fish','drop-time-demon','drop-shining-slime']){
 await go('catalogue/monsters?entry='+id);const img=p.locator('#inspector .exhibit img');await img.evaluate(el=>el.decode());assert.ok((await img.getAttribute('src')).endsWith('/'+id+'.png'));assert.ok(await p.locator('#inspector .monster-plate-source').isVisible());}
assert.deepEqual(errors,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log(width,n);await p.close();}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
