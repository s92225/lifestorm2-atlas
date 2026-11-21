'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const p=await b.newPage({viewport:{width,height:900}}), errors=[];
   p.on('pageerror',err=>errors.push(err.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
   await p.goto(url+'#/catalogue/systems?entry=clairvoyance');
   const panel=p.locator('.skill-sheet');await panel.waitFor();
   assert.equal(await panel.locator('dt').count(),5);
   await p.locator('#skills-door').click();const links=p.locator('#records [data-entry]');
   assert.equal(await links.count(),19);
   assert.equal(await p.evaluate(()=>new Set(LS2.records.filter(r=>r.skill).map(r=>r.skill.goal)).size),19);
   for(const a of await links.all()){
    const id=await a.getAttribute('data-entry');await a.click();
    const row=await p.evaluate(id=>LS2.records.find(r=>r.id===id),id);
    assert.equal(await panel.locator('h2').innerText(),row.title);
    assert.ok((await panel.innerText()).includes(row.skill.name));
    assert.ok(!await panel.locator('details').evaluate(el=>el.open));
    assert.ok(await panel.locator('.skill-mentor img').evaluate(img=>img.decode().then(()=>img.naturalWidth>0)));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await p.goto(url+'#/entry/skill-heal');await panel.locator('dd').last().waitFor();assert.match(await panel.innerText(),/恢復全部 HP/);
   await panel.locator('.map-action').click();await p.locator('#mentor-goal').waitFor();
   assert.equal(await p.locator('#mentor-goal').inputValue(),'heal');assert.equal(await p.locator('#mentor-jump option:checked').getAttribute('value'),'heal');
   await p.goto(url+'#/home');await p.locator('#finder-input').fill('鑑定');await p.locator('#directory-suggestions a').first().click();await panel.waitFor();assert.equal(await panel.locator('h2').innerText(),'識別');
   assert.deepEqual(errors,[]);await p.close();
  }
  console.log('PASS skills: 19 unique records; legacy sight link, selection, ranks, portraits, aliases, trainer route, and mobile/desktop layout.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
