'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const out=process.env.LS2_ATLAS_QA||process.env.LS2_QA;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await browser.newPage({viewport:{width:1173,height:1000}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const goto=hash=>p.goto(url+'#/'+hash);
  const select=p.locator('#list-filter select[name=tag]');
  await goto('quests');await select.waitFor();
  const inventory=await p.evaluate(()=>{
   const rs=LS2.records,ids=new Set(rs.map(r=>r.id)),qs=rs.filter(r=>r.kind==='quest');
   return {total:rs.length,ids:ids.size,count:qs.length,guild:qs.filter(r=>r.tag==='公會委託').length,
    bad:rs.filter(r=>r.sources.some(k=>!LS2.sources[k])||r.related?.some(k=>!ids.has(k))||r.accounts?.some(([k])=>!r.sources.includes(k))).map(r=>r.id),links:qs.map(r=>r.id)};
  });
  assert.equal(inventory.total,inventory.ids);assert.equal(inventory.count,22);assert.equal(inventory.guild,8);assert.deepEqual(inventory.bad,[]);
  await select.selectOption({label:'公會委託'});await p.waitForFunction(()=>document.querySelectorAll('#atlas-subpage .record-row').length===8);
  await p.locator('a.record-row[href="#/entry/quest-kelly"]').click();
  const claims=p.locator('.quest-accounts');await claims.waitFor();
  assert.equal(await claims.evaluate(el=>el.open),false);
  await claims.locator('summary').click();
  assert.match(await claims.innerText(),/2,000 G/);assert.match(await claims.innerText(),/3,000 G/);
  assert.equal(await claims.getByRole('link').count(),3);
  await p.screenshot({path:path.join(out,'kelly-quest.png')});
  await p.goBack();assert.equal(await select.inputValue(),'公會委託');
  for(const id of [...inventory.links,'transfer-emblem','space-gem','bounty-exchange','boss-mendei','boss-kelly']){
   await goto('entry/'+id);
   if(id==='space-gem'){await p.locator('#inspector').getByRole('heading',{name:/SPACE/}).waitFor();continue;}
   await p.locator('#atlas-subpage h1').waitFor();
   assert.ok(!await p.locator('#atlas-subpage').getByText('找不到這個條目',{exact:true}).count());
   assert.ok(await p.locator('#atlas-subpage .evidence').count(),id);
  }
  for(const [id,fact] of [['quest-adventurer','降至 30 級'],['quest-explorer','第 19 站'],['quest-hero','最後一次記錄位置的長老']]){
   await goto('entry/'+id);
   const panel=p.locator('.rank-effects');if(id==='quest-explorer'){assert.equal(await panel.evaluate(el=>el.open),false);await panel.locator(':scope > summary').click();}
   await panel.waitFor();
   assert.ok((await panel.innerText()).includes(fact),id);
   const note=panel.locator('details');
   assert.equal(await note.evaluate(el=>el.open),false);
   assert.doesNotMatch(await panel.innerText(),/天魂|遊戲碼頭|沙威馬|幻殺傭兵團|風之樂園/);
   assert.equal(await panel.locator('a:visible').count(),0);
   await note.locator('summary').click();
   assert.match(await note.innerText(),/減半.*沒有指明轉數或版本/);
   assert.ok(await note.locator('a[href$="/ls2hk/control/control.html"]').first().isVisible());
   await note.locator('summary').click();
   for(const width of [390,1173]){
    await p.setViewportSize({width,height:900});
    assert.ok(await panel.evaluate(el=>el.getBoundingClientRect().right<=innerWidth && el.scrollWidth<=el.clientWidth+1),id);
    assert.ok(await panel.evaluate(el=>el.getBoundingClientRect().top<innerHeight),id+' above fold');
   }
  }
  await goto('home');await p.locator('#finder-input').fill('南希');
  await p.locator('#directory-suggestions a[href="#/entry/quest-explorer"]').click();
  await p.locator('.quest-roster summary').click();assert.equal(await p.locator('.quest-roster tbody tr').count(),19);
  for(const width of [320,390,768,1173]){
   await p.setViewportSize({width,height:920});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'roster '+width);
  }
  for(const [tier,color,label] of [['white','rgb(72, 71, 70)','白色'],['yellow','rgb(130, 85, 17)','黃色'],['purple','rgb(115, 62, 152)','紫色'],['blue','rgb(32, 95, 135)','藍色'],['unclassified',null,null]]){
   await goto('catalogue/equipment?tier='+tier);const table=p.locator('.equipment-table');await table.waitFor();
   assert.equal(await table.getByRole('columnheader').count(),3);
   const name=table.locator('.table-name').first();
   if(label){assert.match(await name.innerText(),new RegExp(label));assert.equal(await name.locator('strong').evaluate(e=>getComputedStyle(e).color),color);}
   else assert.equal(await name.getAttribute('data-name-tier'),'none');
  }
  await goto('catalogue/equipment?entry=weapon-sword-495e1aff28');await p.locator('#inspector h2').waitFor();
  await p.screenshot({path:path.join(out,'equipment-three-columns.png')});
  for(const width of [320,390]){
   await p.setViewportSize({width,height:844});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await goto('quests?tag='+encodeURIComponent('死神主線'));await p.locator('.record-list').waitFor();
   assert.equal(await p.locator('.record-row').count(),3);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await goto('catalogue/equipment?entry=weapon-sword-495e1aff28');await p.locator('#inspector h2').waitFor();
  }
  const notes=await p.request.get(new URL('LifeStorm2-任務攻略查核.md',url).href);assert.equal(notes.status(),200);
  assert.deepEqual(errors,[]);
  console.log('PASS 22 quests, 8 guild commissions; all evidence and related IDs valid; both Kelly fees; 19 mentors and homepage search; four tier colours + unknown, 3 columns, desktop/mobile.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
