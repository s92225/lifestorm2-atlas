'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
(async()=>{const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const width of [360,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),url='http://127.0.0.1:8766/ls2-database/atlas-preview.html',errors=[];
 p.on('pageerror',e=>errors.push(e.message));const $=q=>p.locator(q),check=k=>$('[data-bag-check="'+k+'"]'),qty=k=>$('[data-bag-qty="'+k+'"]'),entry=k=>$('#records [data-entry="recipe-'+k+'"]');
 await p.goto(url+'#/catalogue/spells?page=11&entry=recipe-0711');await $('#stone-bag summary').click();
 assert.equal(await $('#bag-options input[type=checkbox]').count(),13);assert.equal(await $('#bag-options img').count(),13);
 assert.equal(await $('#atlas-sections a[href="#/quests"]').count(),0);assert.ok(await $('#site-nav > a[href="#/quests"]').isVisible());
 await check('life').check();assert.equal(await entry('0000').count(),1);assert.equal(await entry('0001').count(),0);assert.ok(!p.url().includes('page=11'));
 await qty('life').fill('2');await qty('life').press('Tab');assert.equal(await entry('0001').count(),1);
 await check('holy').check();assert.equal(await entry('0002').count(),1);await check('holy').uncheck();
 await qty('life').fill('3');await qty('life').press('Tab');await entry('0101').click();assert.match(await $('.bag-variant').innerText(),/寫法 B/);
 await p.reload();await $('#stone-bag summary').click();assert.equal(await qty('life').inputValue(),'3');await $('#bag-clear').click();assert.match(await $('.result-count').innerText(),/127 招/);
 await check('force').check();assert.match(await $('.result-count').innerText(),/^0 招/);assert.ok(!await $('#inspector').isVisible());
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);console.log('PASS',width,'13 stones, quantities, mixed requirements, alternate recipe, reload, reset and zero matches');await p.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
