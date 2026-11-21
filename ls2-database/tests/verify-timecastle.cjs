'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
global.window=global;require('../timecastle-data.js');
require('../timecastle-indoor-data.js');
const indoor=LS2TimeCastleIndoor;
const sha=src=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',src))).digest('hex');
assert.equal(indoor.first.id,1626);
assert.equal(indoor.ghost,null);
assert.equal(indoor.sourceSha256,sha('assets/timecastle/direction.gif'));
assert.equal(indoor.first.sha256,sha(indoor.first.src));
assert.ok(indoor.checked[0].direct.red>1.9&&indoor.checked[0].direct.slabs>1);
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
   assert.equal(await stages.nth(3).locator('dd').nth(1).getByText('去向未確認').count(),Number(!p.pearl));
   await page.locator(`input[name=tc-lamp][value=${expected==='blue'?'red':'blue'}]`).check();
   assert.equal(await stages.nth(2).getAttribute('data-gate-state'),'unknown');
   assert.equal(await stages.nth(3).getByText('此燈色的去向未確認').count(),2);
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
  const floor=page.getByRole('button',{name:'第一層底圖'});
  await floor.click();
  assert.equal(await floor.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#tc-result').isVisible(),false);
  assert.equal(await page.locator('#tc-indoor').isVisible(),true);
  assert.equal(await page.getByRole('button',{name:/鬼與魔之間.*底圖/}).count(),0);
  assert.equal(await page.locator('#tc-indoor img').evaluate(async i=>{await i.decode();return i.naturalWidth;}),indoor.first.width);
  assert.equal(await page.locator('#tc-indoor svg, #tc-indoor .route-top').count(),0);
  assert.match(new URL(page.url()).hash,/phase=t06&lamp=red&view=indoor/);
  await page.reload();
  assert.equal(await floor.getAttribute('aria-pressed'),'true');
  assert.ok(await page.getByRole('radio',{name:'紅燈'}).isChecked());
  for(const width of [320,390,1024,1440]){
   await page.setViewportSize({width,height:920});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  if(process.env.LS2_ATLAS_QA)await page.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'timecastle-indoor-desktop.png')});
  await page.getByRole('button',{name:'轉場圖',exact:true}).click();
  assert.equal(await page.locator('#tc-indoor').isVisible(),false);
  assert.match(await stages.first().innerText(),/無人小村/);
  await page.goto(url+'#/maps/archive-lake-3');
  await page.locator('#map-context details summary').click();
  const evidence=page.locator('#map-context').getByRole('link',{name:'下載 B2 路線查核'});
  await evidence.waitFor();
  assert.equal(await page.locator('path.route-top').count(),0);
  assert.equal(await evidence.getAttribute('href'),'LifeStorm2-湖洞路線證據.md');
  assert.deepEqual(errors,[]);
  console.log('PASS 九時段 × 兩燈色、1626 室內底圖／轉場圖切換及網址保留；未配對樓層與湖洞冇新增步行線');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
