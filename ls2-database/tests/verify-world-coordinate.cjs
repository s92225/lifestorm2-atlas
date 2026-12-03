'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const settle=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const coordinate=(p,asset,xy)=>p.locator('.world-image').evaluate((img,{asset,xy})=>{
 const world=window.LS2World;
 const meta=world.data.regions[asset]??world.data.places[asset];
 const [x,y]=world.project(meta,xy);
 const rect=img.getBoundingClientRect();
 return [rect.left+x*rect.width/meta.width,rect.top+y*rect.height/meta.height];
},{asset,xy});
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const desktop=await browser.newPage({viewport:{width:1355,height:950}});
  const errors=[];
  desktop.on('pageerror',e=>errors.push(e.message));
  const ready=async(p,hash)=>{
   await p.goto(base+hash);
   await p.locator('.world-stage').scrollIntoViewIfNeeded();
   await p.locator('.world-image').evaluate(img=>img.decode());
   await settle(p);
  };
  const readout=p=>p.getByLabel('X 東、Y 南',{exact:true});
  await ready(desktop,'#/maps?region=grenia');
  const known=[688,1270];
  await desktop.mouse.move(...await coordinate(desktop,'grenia',known));
  assert.equal(await readout(desktop).innerText(),'X 688 · Y 1270');
  await desktop.mouse.move(1,1);
  assert.equal(await readout(desktop).innerText(),'X 688 · Y 1270');
  await desktop.getByRole('button',{name:'放大地圖',exact:true}).click();
  await settle(desktop);
  await desktop.mouse.move(...await coordinate(desktop,'grenia',[625,1131]));
  assert.equal(await readout(desktop).innerText(),'X 625 · Y 1131');
  await ready(desktop,'#/maps/place-laran');
  await desktop.mouse.move(...await coordinate(desktop,'laran',known));
  assert.equal(await readout(desktop).innerText(),'X 688 · Y 1270');
  await ready(desktop,'#/maps?region=londinia');
  assert.equal(await readout(desktop).innerText(),'X — · Y —');
  await desktop.mouse.move(...await coordinate(desktop,'londinia',[133,311]));
  assert.equal(await readout(desktop).innerText(),'X 133 · Y 311');
  assert.deepEqual(errors,[]);

  const phone=await browser.newPage({viewport:{width:390,height:900},hasTouch:true,isMobile:true});
  await ready(phone,'#/maps?region=grenia');
  const [x,y]=await coordinate(phone,'grenia',[900,900]);
  await phone.touchscreen.tap(x,y);
  const result=(await readout(phone).innerText()).match(/^X (\d+) · Y (\d+)$/);
  assert.ok(result,'tap displays a coordinate');
  assert.ok(Math.abs(+result[1]-900)<=5&&Math.abs(+result[2]-900)<=5,'whole-map touch pixels round to a nearby tile');
  await phone.getByRole('button',{name:'放大地圖',exact:true}).tap();
  assert.equal(await readout(phone).innerText(),result[0]);
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('PASS: XY follows the desktop cursor on both world maps and local tiles, adjusts after zoom, and persists after a touch tap.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
