'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
global.window=global;require('../timecastle-data.js');
const {phases,entrances}=LS2TimeCastle;
assert.deepEqual(Object.values(entrances).map(x=>x.xy),[[396,694],[1156,1263],[1126,615],[540,533]]);
assert.deepEqual(phases.map(p=>p.dream.join('')),['WN','WS','NE','NN','ES','EN','SS','SS','WW']);
assert.deepEqual(phases.map(p=>p.pearl?.join('')??null),['WW',null,null,'NW','EN',null,'SE',null,null]);
assert.deepEqual(phases.map(p=>p.ghost.join('-')),['blade-blue','horn-blue','blade-red','horn-red','blade-blue','blade-red','horn-red','horn-blue','blade-red']);
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await b.newPage({viewport:{width:1440,height:980}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await page.goto(url+'#/maps');
  await page.getByRole('link',{name:'時空城轉場'}).click();
  const panel=page.locator('.tc-result'),stages=panel.locator('.tc-stages > li');
  await panel.getByText('雪原',{exact:true}).waitFor();
  assert.equal(await page.locator('.tc-phases input').count(),9);
  assert.equal(await page.locator('.tc-lamps input').count(),2);
  assert.deepEqual(await page.locator('.tc-switches img').evaluateAll(images=>Promise.all(images.map(i=>i.decode().then(()=>i.naturalWidth>0)))),Array(11).fill(true));
  for(const p of phases){
   const ts=page.locator(`input[name=tc-phase][value=${p.id}]`), expected=p.ghost[1];
   await ts.check();
   await page.locator(`input[name=tc-lamp][value=${expected}]`).check();
   const [x,y]=entrances[p.entrance].xy;
   assert.match(await stages.nth(0).innerText(),new RegExp(`東 ${x} · 南 ${y}`));
   assert.match(await stages.nth(2).innerText(),expected==='blue'?/入藍燈/:/入紅燈/);
   assert.equal(await stages.nth(3).locator('dd').nth(1).getByText('舊攻略未記錄').count(),Number(!p.pearl));
   await page.locator(`input[name=tc-lamp][value=${expected==='blue'?'red':'blue'}]`).check();
   assert.equal(await stages.nth(2).getAttribute('data-gate-state'),'unknown');
   assert.equal(await stages.nth(3).getByText('所選燈色未核對').count(),2);
   assert.equal(await stages.nth(3).getByText(/狂氣之壁/).count(),0);
  }
  await page.goto(url+'#/maps/timecastle?phase=t05&lamp=blue');
  await page.reload();
  await page.getByRole('radio',{name:/太陽在右/}).waitFor();
  assert.ok(await page.getByRole('radio',{name:/太陽在右/}).isChecked());
  assert.ok(await page.getByRole('radio',{name:'藍燈'}).isChecked());
  await page.getByRole('radio',{name:/太陽在右/}).press('ArrowRight');
  assert.match(new URL(page.url()).hash,/phase=t06&lamp=blue/);
  assert.equal(await stages.nth(2).getAttribute('data-gate-state'),'unknown');
  await page.getByRole('radio',{name:'紅燈'}).check();
  for(const width of [320,390,768,1024,1440]){
   await page.setViewportSize({width,height:900});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  if(process.env.LS2_ATLAS_QA){
   fs.mkdirSync(process.env.LS2_ATLAS_QA,{recursive:true});
   await page.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'timecastle-desktop.png'),fullPage:true});
   await page.setViewportSize({width:390,height:844});
   await page.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'timecastle-mobile.png'),fullPage:true});
  }
  assert.equal(await panel.locator('svg path, .route-top').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS 九時段 × 兩燈色、來源圖、未知組合、鍵盤操作、網址與桌面／手機；無步行線');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
