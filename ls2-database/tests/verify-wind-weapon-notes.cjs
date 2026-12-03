'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const counts={bow:33,claw:42,staff:37,axe:44,spear:42,sword:77};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const p=await browser.newPage({viewport:{width,height:950}}),errors=[];
   p.setDefaultTimeout(8000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'#/catalogue/equipment');
   const audit=await p.evaluate(async()=>{
    const {weapons}=LS2Catalogues,bySource=Object.create(null),byItem=new Map(LS2.records.map(r=>[r.equipment?.id,r]));
    const byId=new Map(LS2.records.map(r=>[r.id,r]));
    const ids=new Map(),missingImages=[];
    for(const eq of weapons){
     const r=byItem.get(eq.id),key=eq.source.slice(7),acquisition=r?.acquisition;
     if(acquisition?.source!==eq.source||!acquisition?.methods.length)throw Error('No acquisition info for '+eq.title);
     bySource[key]=(bySource[key]??0)+1;
     ids.set(key+':'+eq.title,r.id);
     if(r.droppedBy?.some(id=>!byId.get(id)?.loot?.includes(r.id)))throw Error('Missing reverse drop: '+eq.title);
     if(acquisition.methods.some(m=>!m.text||!m.kind))throw Error('Invalid acquisition row: '+eq.title);
     if(acquisition.notes.some(n=>n.length!==2||!n[0]||!n[1]))throw Error('Invalid equipment note: '+eq.title);
    }
    await Promise.all(weapons.map(async eq=>{
     const r=byItem.get(eq.id),src=r.art?.src??LS2Media.entries[eq.id]?.src;
     if(!src){missingImages.push(eq.title);return;}
     const img=new Image();img.src=src;await img.decode();
    }));
    const withoutAcquisition=LS2.records.filter(r=>r.tag?.startsWith('武器・')&&!r.acquisition).map(r=>r.title);
    const blueClaws=weapons.filter(eq=>eq.source==='weapon-claw'&&eq.tier==='藍色').map(eq=>eq.title);
    return {bySource,missingImages,withoutAcquisition,blueClaws,ids:Object.fromEntries(ids)};
   });
   assert.deepEqual(audit.bySource,counts);
   assert.deepEqual(audit.missingImages,['貴族之劍']);
   assert.deepEqual(audit.withoutAcquisition,[]);
   assert.equal(audit.blueClaws.length,8);assert.ok(audit.blueClaws.includes('貓掌（右）'));
   const info=p.locator('#inspector .item-acquisition');
   const open=async(key,title,sourceNumber)=>{
    await p.goto(base+'#/catalogue/equipment?family='+key+'&entry='+audit.ids[key+':'+title]);
    await info.waitFor({state:'visible'});
    assert.match(await info.getByRole('link',{name:/查看原表備註/}).getAttribute('href'),new RegExp('004a-'+sourceNumber+'\\.html$'));
    return info.innerText();
   };
   assert.match(await open('bow','凍氣之弓',1),/艾斯葛雷姆[\s\S]*冰刃[\s\S]*冰抗性/);
   await info.getByRole('link',{name:/艾斯葛雷姆/}).click();
   await p.locator('#inspector h2').filter({hasText:'艾斯葛雷姆'}).waitFor();
   await p.locator('.loot-index').getByRole('link',{name:/凍氣之弓/}).click();
   await p.locator('#inspector h2').filter({hasText:'凍氣之弓'}).waitFor();
   assert.match(await open('claw','冰爪',2),/未列入手方式[\s\S]*凍刃/);
   assert.match(await open('staff','天使之杖',3),/撒旦[\s\S]*賞金交換[\s\S]*天使帽/);
   assert.match(await open('axe','祝福的鎚矛',4),/賞金交換[\s\S]*ハーディーン[\s\S]*尋寶活動/);
   assert.match(await open('spear','朱槍',5),/布拉斯烏茲持有；是否掉落未確認[\s\S]*DC 版修正/);
   assert.match(await open('sword','大典田光世',6),/鬼 · 時空城[\s\S]*只限劍士[\s\S]*查看《神兵利器》原圖/);
   if(process.env.LS2_ATLAS_QA)await info.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'wind-sword-notes-'+width+'.png')});
   assert.match(await open('sword','鏡之劍',6),/黑之神殿 8 樓/);
   assert.match(await open('sword','斷罪劍',6),/怪物名稱有出入/);
   assert.match(await open('sword','貴族之劍',6),/原表備註空白/);
   await p.goto(base+'#/catalogue/equipment?family=claw&tier=blue');
   assert.equal(await p.locator('a.equipment-link[data-entry]').count(),8);
   assert.ok((await p.locator('a.equipment-link[data-entry]').allTextContents()).some(s=>s.includes('貓掌（右）')));
   await p.goto(base+'#/catalogue/equipment?family=bow&q='+encodeURIComponent('閃光射手'));
   assert.equal(await p.locator('#inspector h2').innerText(),'閃光風暴');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: 275 notes covered, 274 images decoded, acquisition, variants, drop backlinks, colour and search.');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
