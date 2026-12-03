'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [360,1440]){
   const p=await browser.newPage({viewport:{width,height:950}}),errors=[];
   p.setDefaultTimeout(8000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'#/catalogue/equipment');
   const filter=p.getByRole('combobox',{name:'魔法抗性',exact:true});
   const report=p.locator('.resistance-report[data-report="ice"]');
   const badge=p.locator('.equipment-table .resistance-list li');
   await filter.selectOption('ice-tested');
   assert.match(p.url(),/resistance=ice-tested/);
   assert.equal(await p.locator('.equipment-table tbody tr').count(),10);
   assert.deepEqual((await badge.filter({hasText:/冰系魔法傷害/}).allInnerTexts()).reduce((counts,v)=>{
    counts[v]=(counts[v]??0)+1;return counts;
   },{}),{'冰系魔法傷害 −5%':6,'冰系魔法傷害 −10%':4});
   assert.ok(await report.isVisible());
   await report.locator('summary').click();
   assert.match(await report.innerText(),/8 星（50%）＋裝備 50% ＝ 100%[\s\S]*冰原企鵝[\s\S]*其他冰系魔法及版本未核對/);
   assert.equal(await report.locator('li').count(),4);
   assert.match(await report.innerText(),/冰之杖[\s\S]*寒冰之杖[\s\S]*神殿披風：冰系魔法傷害 −5%/);

   await p.getByRole('button',{name:'盾',exact:true}).click();
   assert.equal(await p.locator('.equipment-table tbody tr').count(),2);
   await p.locator('.equipment-table a[data-entry="armor-2-70b4989972"]').click();
   const detail=p.locator('#inspector .resistance-detail');
   assert.match(await detail.innerText(),/魔法抗性[\s\S]*冰系魔法[\s\S]*傷害 −10%[\s\S]*玩家實測/);
   await p.reload();
   assert.equal(await filter.inputValue(),'ice-tested');
   assert.equal(await p.locator('.equipment-table tbody tr').count(),2);
   await p.getByRole('button',{name:'重設篩選'}).click();
   assert.equal(await filter.inputValue(),'');
   assert.ok(await report.isHidden());

   await filter.selectOption('fire');
   assert.equal(await p.locator('.equipment-table tbody tr').filter({hasText:'寒冰之杖'}).count(),0);
   assert.ok((await badge.allInnerTexts()).some(s=>/火系魔法抗性提高|火系魔法傷害 −/.test(s)));
   await filter.selectOption('fire-tested');
   assert.match(p.url(),/resistance=fire-tested/);
   assert.equal(await p.locator('.equipment-table tbody tr').count(),4);
   assert.equal(await p.locator('.equipment-table tbody tr').filter({hasText:/炎之杖|暴炎之杖/}).count(),0);
   assert.ok(await report.isHidden());
   const fireReport=p.locator('.resistance-report[data-report="fire"]');
   await fireReport.locator('summary').click();
   assert.match(await fireReport.innerText(),/8 星（50%）＋裝備 40% ＝ 90%[\s\S]*並非完全免疫[\s\S]*炎之杖[\s\S]*暴炎之杖/);
   await p.locator('.equipment-table a[data-entry="armor-1-bd8cfe74a1"]').click();
   assert.match(await detail.innerText(),/冰系魔法[\s\S]*傷害 −10%[\s\S]*火系魔法[\s\S]*傷害 −10%/);
   await p.locator('.equipment-table a[data-entry="armor-5-6987d90907"]').click();
   assert.match(await detail.innerText(),/火系魔法[\s\S]*傷害 −10%/);
   assert.doesNotMatch(await detail.innerText(),/冰系魔法/);
   await p.goto(base+'#/entry/weapon-staff-bf683ebb9c');
   const legacy=p.locator('#atlas-subpage .resistance-detail');
   assert.match(await legacy.innerText(),/冰系魔法[\s\S]*抗性提高[\s\S]*幅度未確認[\s\S]*火系魔法[\s\S]*抗性降低/);
   assert.doesNotMatch(await legacy.innerText(),/玩家實測|10%/);

   await p.goto(base+'#/catalogue/equipment?q='+encodeURIComponent('天使杖')+'&resistance=ice-tested');
   assert.match(await p.locator('#inspector .resistance-detail').innerText(),/冰系魔法[\s\S]*傷害 −5%/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS '+width+'px: ice and fire filters, shared stats, unresolved names, legacy and both builds.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
