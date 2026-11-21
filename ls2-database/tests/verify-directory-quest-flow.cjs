'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{for(const width of [360,1440]){
  const p=await b.newPage({viewport:{width,height:900}}),errors=[];
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'頁面超出畫面寬度');
  await p.goto(url+'#/home');
  const links=p.locator('.home-index-groups a');await links.first().waitFor();
  const paths=await links.evaluateAll(els=>els.map(el=>el.getAttribute('href')));
  assert.equal(paths.length,16);assert.equal(new Set(paths).size,16);await fits();
  await p.locator('.home-index-groups a[href="#/quests"]').click();
  const list=p.locator('.quest-list');await list.waitFor();
  assert.match(await list.locator('[href="#/entry/quest-mine"] .quest-facts').innerText(),/完成迪克的開店許可任務/);
  assert.match(await list.locator('[href="#/entry/quest-kelly"] .quest-facts').innerText(),/2,000 或 3,000 G/);
  assert.match(await p.locator('.rank-feature a[href="#/entry/quest-adventurer"]').innerText(),/30 級/);
  assert.ok(await p.evaluate(()=>window.LS2.records.filter(r=>r.kind==='quest').every(r=>r.questPreview?.reward&&r.questPreview?.condition)));await fits();
  await p.goto(url+'#/entry/quest-explorer?goal=heal&view=route');
  const chart=p.locator('.mentor-route-port');await chart.waitFor();assert.equal(await chart.locator('g.mr-stop').count(),19);
  assert.equal(await chart.locator('g[data-final="true"]').getAttribute('data-station'),'heal');
  const start=chart.getByRole('link',{name:/砂時鐘起點/});await start.waitFor();await fits();await start.click();
  await p.waitForURL(u=>u.hash.includes('mark=sand-clock-start'));await p.getByRole('heading',{name:/砂時鐘任務.*拉蘭王宮/}).first().waitFor();assert.deepEqual(errors,[]);
  console.log(width+'px: PASS — 16 distinct links; quest rewards, requirements, rank and missing data fields; origin separate from 19 stops and links to palace landmark.');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
