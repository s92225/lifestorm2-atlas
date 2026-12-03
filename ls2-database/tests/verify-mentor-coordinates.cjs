'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const entry=(process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html')+'#/entry/quest-explorer?view=terrain&goal=bow&station=mage&region=mainland';
const out=process.env.LS2_ATLAS_QA;
const pause=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function probe(p,local){
 const im=p.locator('.mg-terrain'),stage=p.locator('.mg-stage');
 const xy=await im.evaluate((el,[u,v])=>{const b=el.getBoundingClientRect();return [b.x+u*b.width/el.naturalWidth,b.y+v*b.height/el.naturalHeight];},local);
 const b=await stage.boundingBox();assert.ok(xy[0]>b.x&&xy[0]<b.x+b.width&&xy[1]>b.y&&xy[1]<b.y+b.height,'reference tile must be on screen');
 return xy;
}
async function checkReading(p,expected,tolerance){
 await p.locator('.mg-coordinate').waitFor();
 const text=await p.locator('.mg-coordinate').textContent(),match=/東 (\d+) · 南 (\d+)/.exec(text);
 assert.ok(match&&expected.every((v,i)=>Math.abs(Number(match[i+1])-v)<=tolerance),JSON.stringify({text,expected,tolerance}));
}
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.LS2_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1355,height:935}}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));await p.goto(entry);
  const stage=p.locator('.mg-stage'),menu=p.locator('.mg-coordinate');
  for(const [region,pixel,tile,tag,landmark] of [
   ['mainland',[3008,2798.625],[600,900],'sight',[359,1307]],
   ['island',[850,685.0625],[180,241],'mage',[129,55]]
  ]){
   await p.locator('[data-geo-region='+region+']').click();await p.locator('[data-geo-action=fit]').click();
   await p.locator('.mg-terrain').evaluate(i=>i.decode());await stage.scrollIntoViewIfNeeded();await pause(p);
   let xy=await probe(p,pixel);await p.mouse.move(...xy);await pause(p);await checkReading(p,tile,3);
   await p.mouse.wheel(0,-120);await pause(p);await checkReading(p,tile,3);
   await stage.focus();await p.keyboard.press('ArrowDown');await pause(p);
   xy=await probe(p,pixel);await p.mouse.move(...xy);await pause(p);await checkReading(p,tile,3);
   await p.locator('[data-geo-action=fit]').click();await pause(p);await p.locator('[data-geo-pin='+tag+']').hover();await pause(p);await checkReading(p,landmark,0);
   assert.match(await menu.textContent(),/地標/);
   if(out&&region==='mainland')await p.locator('.mentor-viewer').screenshot({path:path.join(out,'mentor-world-hover.png')});
   const r=await stage.boundingBox();await p.mouse.move(r.x+1,r.y+1);await pause(p);assert.ok(await menu.isHidden(),'outside the map diamond');
   await p.mouse.move(0,0);await pause(p);assert.ok(await menu.isHidden(),'clear on leaving the map');
  }
  await p.locator('[data-transport]').click();await p.locator('.mg-transit-reader select').selectOption('ruine');
  await p.locator('[data-link-pin="ruine:0"]').hover();await pause(p);await checkReading(p,[585,498],0);
  assert.deepEqual(errors,[]);await p.close();
  const phone=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await phone.goto(entry);await phone.locator('[data-geo-region=island]').click();const s=phone.locator('.mg-stage');await s.scrollIntoViewIfNeeded();
  await phone.locator('.mg-terrain').evaluate(i=>i.decode());await pause(phone);
  const xy=await probe(phone,[850,685.0625]);await phone.touchscreen.tap(...xy);await pause(phone);await checkReading(phone,[180,241],3);
  console.log('PASS: game east/south on both maps, wheel zoom, pan, exact coordinates for offset mentor/transport labels, blank space, leave and touch tap.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
