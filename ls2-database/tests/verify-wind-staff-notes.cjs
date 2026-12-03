'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const article=(id)=>base+'#/catalogue/equipment?family=staff&entry='+id;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const p=await browser.newPage({viewport:{width,height:920}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(article('weapon-staff-8d18375fa6'));
   const info=p.locator('.item-acquisition:visible');
   await info.waitFor();
   const audit=await p.evaluate(async()=>{
    const rows=LS2.records.filter(r=>r.equipment?.source==='weapon-staff'), byId=new Map(LS2.records.map(r=>[r.id,r]));
    return {
     count:rows.length,
     annotated:rows.filter(r=>r.acquisition?.source==='weapon-staff').length,
     decoded:(await Promise.all(rows.map(async r=>{const im=new Image();im.src=r.art?.src;await im.decode();return im.naturalWidth>0;}))).filter(Boolean).length,
     missing:rows.filter(r=>r.acquisition?.methods.some(m=>/^入手未/.test(m.kind))).length,
     blank:rows.filter(r=>r.acquisition?.methods.some(m=>m.kind==='入手未記載')).length,
     broken:rows.flatMap(r=>(r.droppedBy??[]).filter(id=>!byId.get(id)?.loot?.includes(r.id))).length
    };
   });
   assert.deepEqual(audit,{count:37,annotated:37,decoded:37,missing:3,blank:2,broken:0});
   assert.match(await info.innerText(),/怪物掉落[\s\S]*撒旦 · 古代遺跡最下層[\s\S]*賞金交換[\s\S]*全抗性提高[\s\S]*天使帽及翼靴/);
   assert.match(await info.getByRole('link',{name:/查看原表備註/}).getAttribute('href'),/004a-3\.html$/);
   if(process.env.LS2_ATLAS_QA)await info.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'staff-notes-'+width+'.png')});
   await info.getByRole('link',{name:/撒旦/}).click();
   await p.locator('#inspector h2').filter({hasText:'撒旦'}).waitFor();
   await p.locator('.loot-index').getByRole('link',{name:/天使之杖/}).click();
   await p.locator('#inspector h2').filter({hasText:'天使之杖'}).waitFor();
   await p.goto(article('pine-staff'));assert.match(await info.innerText(),/賽斯販售[\s\S]*木乃伊[\s\S]*怪我人/);
   await p.goto(article('weapon-staff-518d85e6aa'));assert.match(await info.innerText(),/金色巨人兵[\s\S]*只限杖使[\s\S]*解除中毒及石化/);
   await p.goto(article('weapon-staff-f5cbda9761'));assert.match(await info.innerText(),/原表備註空白/);
   await p.goto(article('weapon-staff-3cb2cef5fd'));assert.match(await info.innerText(),/原表明記詳情不明/);
   await p.goto(base+'#/entry/weapon-staff-d236cafb66');assert.match(await info.innerText(),/賞金交換[\s\S]*火抗性提高，冰抗性降低/);
   await p.goto(base+'#/catalogue/equipment?family=staff');
   for(const [tier,count,sample,label] of [['yellow',9,'黃金之杖','黃色'],['purple',8,'天使之杖','紫色'],['blue',6,'星之杖','藍色']]){
    await p.locator('#equipment-filters select[name=tier]').selectOption(tier);
    await p.waitForURL(u=>new URLSearchParams(u.hash.split('?')[1]).get('tier')===tier);
    const rows=p.locator('a.equipment-link');
    assert.equal(await rows.count(),count);
    const item=rows.filter({hasText:sample});
    assert.ok((await item.innerText()).includes(label));
    await item.click();
    await p.locator('#inspector h2').filter({hasText:sample}).waitFor();
    assert.equal(await p.locator('#inspector .entry-category .tier').innerText(),label);
    if(tier!=='yellow'){
     const source=p.locator('#inspector details').filter({has:p.getByText('原表與資料來源',{exact:true})});
     await source.locator('summary').click();
     assert.match(await source.innerText(),new RegExp('原表裝備色階[\\s\\S]*裝備\\(黃色\\)[\\s\\S]*依玩家更正：'+label));
    }
   }
   await p.goto(base+'#/catalogue/equipment?family=staff&q='+encodeURIComponent('星杖尊師'));
   assert.equal(await p.locator('#inspector h2').innerText(),'星之杖');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px:',audit,'; applied filters: 黃色 9、紫色 8、藍色 6');await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
