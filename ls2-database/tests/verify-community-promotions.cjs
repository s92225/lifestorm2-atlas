'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [360,1440]){
   const p=await browser.newPage({viewport:{width,height:950}}), errors=[];
   p.setDefaultTimeout(8000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'#/entry/quest-adventurer');
   const first=p.getByRole('region',{name:'一轉：玩家伺服器攻略'});
   await first.waitFor();
   assert.match(await first.innerText(),/1 片光輝魚鱗[\s\S]*70 級辦理的回報，最低等級尚未確認/);
   await p.goto(base+'#/entry/quest-explorer');
   const second=p.getByRole('region',{name:'二轉：目標技能導師留到最後'});
   await second.waitFor();
   assert.match(await second.innerText(),/其他 18 位導師[\s\S]*第 19 站/);
   assert.doesNotMatch(await second.innerText(),/試煉武器/);
   assert.ok(await p.locator('#mentor-planner select').first().isVisible());
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await second.getByText('備註：玩家攻略與實測日期',{exact:true}).click();
   assert.match(await second.innerText(),/2026-10-25[\s\S]*轉載[\s\S]*不應混入十九站路線/);
   await p.goto(base+'#/entry/quest-hero');
   const third=p.getByRole('region',{name:'三轉：玩家伺服器攻略與實測'});
   await third.waitFor();
   assert.match(await third.innerText(),/三轉後，角色等級減半[\s\S]*1,000,000 G 是定期存款，並非即時現金/);
   assert.doesNotMatch(await third.innerText(),/等級不變/);
   assert.match(await p.locator('.rank-effects').innerText(),/等級減半，已確認/);
   const pageSource=await p.content();
   for(const message of ['1566874011869257741','1563917678593310741','1573531547104186464','1575505427259588820'])assert.ok(!pageSource.includes(message));
   await p.locator('.star-feature').click();
   const version=p.locator('.star-version-note');
   assert.match(await version.innerText(),/二、三轉按等級減半計算[\s\S]*三轉減半已確認/);
   await version.getByRole('link',{name:'查看三轉規則'}).click();
   await third.waitFor();
   await p.goto(base+'#/search?q='+encodeURIComponent('試煉武器'));
   await p.locator('a.record-row[href="#/entry/quest-explorer"]').waitFor();
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS '+width+'px: three promotion reports, legacy map, planner caveat, search, no new private source links.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
