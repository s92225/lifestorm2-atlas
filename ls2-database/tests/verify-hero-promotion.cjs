'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const entry='#/entry/quest-hero';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [320,390,1440]){
   const p=await browser.newPage({viewport:{width,height:950}}),errors=[],submitted=[];
   p.setDefaultTimeout(10000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/api/feedback'))submitted.push(r.url());});
   const guide=p.getByRole('region',{name:'三轉路線'}),form=p.locator('#fb-form');
   await p.goto(base+entry);
   await guide.waitFor();
   assert.ok(await form.isHidden());
   assert.match(await guide.innerText(),/70 級可轉[\s\S]*建議 80 級以上[\s\S]*現行最低等級未確認/);
   assert.match(await p.locator('.detail-intro').innerText(),/只需完成其中一線/);
   const black=guide.getByRole('region',{name:'黑島路線'}),white=guide.getByRole('region',{name:'白島路線'});
   assert.match(await black.innerText(),/夜間入門[\s\S]*東 180、南 697[\s\S]*首領不受魔法傷害[\s\S]*闇黑戒指/);
   assert.match(await white.innerText(),/日間入門[\s\S]*東 1399、南 732[\s\S]*物理武器無效[\s\S]*SPACE 魔石/);
   for(const [title,total] of [['黑之神殿',15],['黑之塔',8],['白島地下道',3],['白之塔',17]]){
    const table=guide.locator('details.hero-floors').filter({hasText:title+'逐層座標'});
    await table.locator('summary').click();
    assert.equal(await table.locator('tbody tr:visible').count(),total);
    if(title==='白之塔'){
     assert.match(await table.locator('tbody tr').nth(2).innerText(),/3F 第一段[\s\S]*40,38[\s\S]*下樓/);
     assert.match(await table.locator('tbody tr').last().innerText(),/15F[\s\S]*8,10[\s\S]*白之間/);
    }
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.match(await guide.innerText(),/10–15 秒[\s\S]*國王交談升為勇者[\s\S]*1,000,000 G[\s\S]*最後記錄點/);
   await p.getByText('備註：原始記錄差異',{exact:true}).click();
   assert.match(await p.locator('.quest-accounts').innerText(),/DEF \+100[\s\S]*DEF −100/);
   if(process.env.LS2_ATLAS_QA)await p.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'hero-promotion-'+width+'.png')});
   await black.getByRole('link',{name:'黑之神殿原圖'}).click();
   await p.getByRole('heading',{name:'黑之神殿',level:1}).waitFor();
   await p.goto(base+'?feedback=open'+entry);
   await form.waitFor();
   assert.match(await form.locator('.fb-page').innerText(),/探險家 → 勇者/);
   assert.equal(await p.locator('.fb-launch').getAttribute('aria-expanded'),'true');
   await form.getByRole('button',{name:'收起意見視窗'}).click();
   assert.ok(await form.isHidden());assert.deepEqual(submitted,[]);
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: two quest paths, 43 transitions, known map, source differences, direct feedback (no submission).');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
