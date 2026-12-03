'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const env=vm.createContext({window:{}});
for(const name of ['mentor-guide','mentor-feather'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'),env);
const {LS2MentorFeather:feather,LS2MentorGuide:guide}=env.window;
for(const [goal] of Object.entries(guide.stops)){
 for(const arrival of ['day','night']){
  for(const count of [0,1,2]){
   const p=feather.route(goal,arrival,count), order=p.legs.flatMap(([,ids])=>ids);
   assert.equal(order.at(-1),goal);
   assert.equal(order.length,19);
   assert.equal(new Set(order).size,19);
   assert.ok(p.actions.length<=count);
   assert.ok(p.ships>=0);
   if(!count)assert.equal(JSON.stringify(p.legs),JSON.stringify(guide.itinerary(goal,arrival)));
   if(goal==='ferry')assert.ok(!p.actions.some(a=>a.from==='island'));
   for(const a of p.actions){
    assert.equal(order[order.indexOf(a.after)+1],a.before);
    assert.ok(a.hub.href.startsWith('#/maps?region=grenia&focus='));
    if(a.from==='island'){
     assert.ok(order.indexOf('ferry')<order.indexOf('monk')&&order.indexOf('ferry')<order.indexOf('sword'));
     assert.equal(a.after,arrival==='day'?'sword':'monk');
    }
   }
   if(p.extra)assert.ok(p.extra.p>p.actions.at(-1).p);
  }
 }
}
assert.equal(guide.itinerary('bow','day').find(l=>l[2]==='island')[1].at(-1),'ferry');
assert.ok(feather.route('heal','day',2).tunnels===1);
assert.ok(feather.route('mage','day',1).extra);
console.log('PASS: 19 skills × 2 arrivals × 3 carried-feather budgets; timing, required boat NPC and finish preserved.');

(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const k='ls2.explorer-itinerary.v1';
   if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({goal:'bow',arrival:'day',active:'cleric',done:['cleric'],plate:'mainland'}));
  });
  await page.goto(base+'#/entry/quest-explorer?goal=bow');
  const $=s=>page.locator(s);
  const clock=$('#mentor-clock'),goal=$('#mentor-goal'),stock=$('#mentor-feathers'),jump=$('#mentor-jump'),mark=$('.mentor-check input');
  await clock.waitFor();assert.match(await clock.locator('option:checked').innerText(),/砂時鐘 1.*1\/19/);
  assert.ok(await mark.isChecked());
  const featherHelp=$('.mentor-feather-plan');
  assert.ok(await featherHelp.isHidden());
  await $('.mentor-reference > summary').click();
  await featherHelp.locator('summary').click();
  assert.match(await featherHelp.innerText(),/每個遊戲日合計可向長老領兩根[\s\S]*去程必須由拉蘭港搭船/);
  assert.equal(await featherHelp.locator('[data-feather-stop]').count(),2);
  await featherHelp.locator('[data-feather-stop]').first().click();
  assert.match(await $('.mentor-leg-reading').innerText(),/魔法之羽[\s\S]*初始島返回拉蘭的渡船/);
  await stock.selectOption('0');
  assert.equal(await featherHelp.locator('[data-feather-stop]').count(),0);
  await page.getByRole('button',{name:/新增砂時鐘/}).click();
  assert.match(await clock.locator('option:checked').innerText(),/砂時鐘 2.*0\/19/);
  await goal.selectOption('mage');
  assert.match(await $('.mentor-stationhead').innerText(),/19 \/ 19[\s\S]*魔法師/);
  await jump.selectOption('cleric');
  assert.ok(!await mark.isChecked());
  assert.match(await $('.mentor-visit').innerText(),/只記入 砂時鐘 2/);
  assert.match(await $('.mentor-clock-station').innerText(),/砂時鐘 1[\s\S]*已訪/);
  await jump.selectOption('bow');
  assert.match(await $('.mentor-clock-station').innerText(),/砂時鐘 1[\s\S]*終點・先完成其他 18 站/);
  await mark.check();
  await $('.mentor-clock-station [data-clock-at-stop="1"]').click();
  assert.equal(await clock.inputValue(),'1');
  assert.equal(await goal.inputValue(),'bow');
  assert.equal(await stock.inputValue(),'0');
  assert.equal(await jump.inputValue(),'bow');
  assert.ok(!await mark.isChecked());
  await clock.selectOption('2');
  assert.equal(await goal.inputValue(),'mage');
  assert.ok(await mark.isChecked());
  await page.reload();
  assert.equal(await goal.inputValue(),'mage');
  assert.ok(await mark.isChecked());
  await clock.selectOption('1');await jump.selectOption('cleric');
  assert.ok(await mark.isChecked());
  const help=$('.mentor-clock-help');
  await $('.mentor-reference > summary').click();
  await help.locator('summary').click();assert.match(await help.innerText(),/只把這次要更新的砂時鐘留在身上[\s\S]*共用羽毛/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS '+width+'px: route steps, old progress migrated, independent same-station tracking, final-stop warning, reload.');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
