'use strict';
const path=require('node:path'), assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
(async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const base=process.env.LS2_SITE_ORIGIN;const p=await b.newPage();p.setDefaultTimeout(8500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base+'/')&&r.status()>=400)errors.push(r.status()+' '+r.url());});
for(const w of [390,1440]){await p.setViewportSize({width:w,height:900});
await p.goto(base+'/');await p.locator('.home-index-groups').waitFor();assert.equal(p.url(),base+'/');
assert.ok(await p.locator('#atlas-home img:visible').first().evaluate(im=>im.decode().then(()=>im.naturalWidth>0)));
await p.locator('.home-index-groups a[href="#/quests"]').click();await p.locator('.quest-list').waitFor();assert.equal(p.url(),base+'/#/quests');
const query='?from=bookmark', route='#/maps?region=grenia&layer=quest&mark=sand-clock-start';
await p.goto(base+'/ls2-database/atlas-preview.html'+query+route);await p.getByRole('heading',{name:/砂時鐘任務.*拉蘭王宮/}).first().waitFor();
assert.equal(p.url(),base+'/'+query+route);await p.reload();await p.locator('.world-stage').waitFor();}
assert.deepEqual(errors,[]);console.log('PASS plain /, quest navigation, original bookmark query + map fragment, reload and media at 390/1440px');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
