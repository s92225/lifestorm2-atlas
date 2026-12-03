'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const p=await browser.newPage({viewport:{width,height:950}}), errors=[];
   p.setDefaultTimeout(12000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'#/changelog');
   const log=p.locator('.update-release').first();
   await log.getByRole('heading',{name:'更正二、三轉規則，補充網頁版掉寶'}).waitFor();
   assert.equal(await log.locator('time').getAttribute('datetime'),'2026-11-29');
   await log.getByRole('link',{name:'二轉砂時鐘任務'}).click();
   const second=p.getByRole('region',{name:'二轉：目標技能導師留到最後'});
   assert.match(await second.innerText(),/先拜訪其他 18 位導師[\s\S]*第 19 站/);
   assert.doesNotMatch(await second.innerText(),/試煉武器/);
   const goal=p.locator('#mentor-goal');
   await goal.selectOption('bow');
   await p.locator('.mentor-index summary').click();
   const legs=await p.locator('.mentor-legs [data-stop]').evaluateAll(nodes=>nodes.map(n=>n.dataset.stop));
   assert.equal(new Set(legs).size,19);
   assert.equal(legs.at(-1),'bow');
   await p.goto(base+'#/entry/quest-hero');
   const third=p.getByRole('region',{name:'三轉：玩家伺服器攻略與實測'});
   assert.match(await third.innerText(),/三轉後，角色等級減半/);
   assert.match(await p.locator('.rank-effects').innerText(),/等級減半，已確認/);
   await p.locator('.star-feature').click();
   assert.match(await p.locator('.star-version-note').innerText(),/三轉減半已確認/);
   const inspector=p.locator('#inspector');
   await p.goto(base+'#/catalogue/equipment?family=bow&entry=weapon-bow-ice-web');
   await inspector.getByRole('heading',{name:'冰之弓',exact:true}).waitFor();
   await inspector.locator('.item-acquisition').getByRole('link',{name:/冰原巨人/}).click();
   assert.match(await inspector.locator('.loot-index').innerText(),/冰之弓[\s\S]*掉落率未確認/);
   for(const [id,rx] of [
    ['air-gem',/1005 號地圖[\s\S]*迷宮蜘蛛[\s\S]*3%/],
    ['elect-gem',/497、南 710[\s\S]*魔女之館購買[\s\S]*舊版通緝獎賞/],
    ['inteli-gem',/紅色及綠色撒旦皆可掉落[\s\S]*現行版樓層及掉落率尚未確認/],
    ['metal-gem',/未指明是哪座神殿[\s\S]*舊版掉落位置/]
   ]){
    await p.goto(base+'#/catalogue/magic-stones?entry='+id);
    assert.match(await inspector.locator('.stone-methods').innerText(),rx);
   }
   assert.equal(await p.locator('script[src*="community-notes.js"]').count(),0);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS release '+width+'px: changelog, promotion order and level, planner, item cross-link, four magic crystals.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
