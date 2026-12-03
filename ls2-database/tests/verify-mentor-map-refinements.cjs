'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [320,390,1440]){
   const p=await browser.newPage({viewport:{width,height:950}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(10000);
   await p.goto(base+'#/entry/quest-explorer');
   await p.locator('#mentor-goal').selectOption('flame');
   const $=q=>p.locator(q),goal=$('#mentor-goal');
   const bar=await $('.mentor-clockbar').evaluate(box=>[...box.querySelectorAll('select,button')].map(n=>[n.getBoundingClientRect().bottom,n.getBoundingClientRect().height]));
   assert.equal(bar.length,4);
   assert.ok(bar.every(([,h])=>h>=39));
   if(width>720)assert.ok(bar.every(([bottom])=>Math.abs(bottom-bar[0][0])<=1));
   const ref=$('.mentor-reference > summary');
   assert.ok(await $('.mentor-feather-plan').isHidden());assert.ok(await $('.mentor-clock-help').isHidden());
   await ref.click();assert.ok(await $('.mentor-feather-plan').isVisible());assert.ok(await $('.mentor-clock-help').isVisible());
   assert.ok(await $('.mentor-reference-panel').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}));
   await ref.press('Escape');assert.ok(await $('.mentor-feather-plan').isHidden());
   await $('#mentor-jump').selectOption('cleric');
   const visit=$('.mentor-check input'),pin=$('[data-geo-pin=cleric]'),tip=$('.mg-coordinate');
   const marker=$('[data-geo-extra=quest-start]');
   assert.ok(await visit.evaluate(el=>!!(el.closest('.mentor-visit').compareDocumentPosition(document.querySelector('.mentor-find'))&Node.DOCUMENT_POSITION_FOLLOWING)));
   await visit.check();assert.equal(await pin.getAttribute('data-visited'),'true');assert.ok(await pin.locator('.mg-visit-mark').isVisible());
   assert.match(await pin.getAttribute('aria-label'),/已訪/);
   const color=loc=>loc.evaluate(el=>getComputedStyle(el).backgroundColor);
   assert.notEqual(await color(pin),await color($('[data-geo-pin=flame]')));
   await p.getByRole('button',{name:/新增砂時鐘/}).click();
   await $('#mentor-jump').selectOption('cleric');
   assert.equal(await pin.getAttribute('data-visited'),'false');
   assert.ok(await pin.locator('.mg-visit-mark').isHidden());
   assert.ok(!await visit.isChecked());
   await $('#mentor-clock').selectOption('1');
   assert.ok(await visit.isChecked());assert.ok(await pin.locator('.mg-visit-mark').isVisible());
   await marker.hover();
   await p.waitForFunction(()=>document.querySelector('.mg-coordinate').textContent.includes('東 782 · 南 1233'));
   assert.match(await tip.innerText(),/東 782 · 南 1233（約）/);
   await marker.click();
   assert.match(await $('.mg-link-detail').innerText(),/東 782\s+南 1233 · 王宮地標（約）/);
   if(process.env.LS2_MAP_SHOT){
    await $('.mg-back').click();
    await goal.selectOption('flame');
    await $('#mentor-jump').selectOption('cleric');
    await $('.mentor-viewer').screenshot({path:path.join(process.env.LS2_MAP_SHOT,'mentor-refined-'+width+'.png')});
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS '+width+'px: palace landmark, color/check and per-clock state, checkbox order, aligned settings and hidden references.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
