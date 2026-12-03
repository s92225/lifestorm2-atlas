'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const p=await browser.newPage({viewport:{width,height:900}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const go=route=>p.goto(base+'#/'+route);
   const equip=id=>go('catalogue/equipment?entry='+id);
   const head=p.locator('#inspector h2'), info=p.locator('.item-acquisition:visible');
   await equip('weapon-sword-9b776f6835');
   const data=await p.evaluate(()=>{
    const rows=LS2.records.filter(r=>r.sources.includes('sacred-swords')&&r.acquisition),ids=new Map(LS2.records.map(r=>[r.id,r]));
    return [rows.length,rows.filter(r=>r.acquisition.image).length,rows.filter(r=>r.acquisition.methods.some(m=>m.kind==='怪物掉落')).length,rows.filter(r=>r.acquisition.methods.some(m=>m.kind.startsWith('入手未'))).length,rows.filter(r=>r.droppedBy?.some(id=>!ids.get(id)?.loot.includes(r.id))).length,[...new Set(rows.map(r=>r.acquisition.image?.src).filter(Boolean))]];
   });
   assert.deepEqual(data.slice(0,5),[69,68,29,2,0]);assert.equal(data[5].length,42);
   assert.ok(await p.evaluate(async files=>(await Promise.all(files.map(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalWidth===40;}))).every(Boolean),data[5]));
   assert.match(await info.innerText(),/黑龍 · 火山/);
   assert.equal(await info.locator('img').evaluate(async i=>{await i.decode();return i.naturalWidth;}),40);
   if(process.env.LS2_ATLAS_QA)await info.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'sacred-sword-'+width+'.png')});
   await info.getByRole('link',{name:/黑龍/}).click();await head.filter({hasText:'黑龍'}).waitFor();
   await p.locator('.loot-index').getByRole('link',{name:/賢者之剣/}).click();await head.filter({hasText:'賢者之剣'}).waitFor();
   await equip('weapon-sword-83f0ce042c');assert.match(await info.innerText(),/怪物掉落[\s\S]*希卡利加卡亞庫莫諾[\s\S]*賞金交換[\s\S]*雷冥帝霸炎功/);
   await equip('long-sword');assert.match(await info.innerText(),/購買[\s\S]*拉蘭王城[\s\S]*寬劍/);assert.equal(await info.locator('dt').count(),1);
   await equip('short-sword');assert.match(await info.innerText(),/鬼小僧[\s\S]*ATK \+5/);
   await equip('barbaro-sword');assert.match(await info.innerText(),/完成迪克的採礦任務/);
   await equip('small-blade');assert.match(await info.innerText(),/寶箱[\s\S]*冒險道場/);
   await equip('sacred-sword-sharp-saber');assert.match(await info.innerText(),/怪物掉落[\s\S]*裘邦/);
   await equip('weapon-sword-b9f49be60d');assert.match(await info.innerText(),/賞金交換[\s\S]*尚未確認/);
   await info.getByText('備註：來源差異').click();assert.match(await info.innerText(),/裘邦/);
   await equip('weapon-sword-eb84baa25a');assert.match(await info.innerText(),/節慶活動[\s\S]*御神籤[\s\S]*未附這件裝備的圖片/);
   await go('entry/sacred-sword-guardian');assert.match(await info.innerText(),/尼斯島/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   await p.close();console.log('PASS '+width+'px: 69 source records, 68 illustrated, 29 drops, originals decoded and item/monster links.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
