const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),root=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html',errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto(root+'#/maps?region=grenia&layer=transit&mark=transit-ruine-0');
 const conn=p.locator('.wf-connection');await conn.first().waitFor();
 assert.deepEqual((await conn.evaluateAll(n=>n.map(e=>e.dataset.connection))).sort(),['capital','desert','snow','temple']);
 const dock=async route=>p.locator('circle[data-anchor-field="transit-'+route+'-0"]').evaluate(el=>[el.cx.baseVal.value,el.cy.baseVal.value]);
 const [startX,startY]=await dock('ferry'),[northX,northY]=await dock('capital');
 assert.ok(northX>startX&&northY<startY,'索利爾碼頭應在初始之島碼頭的右上方，兩個標記不能疊在一起');
 const inspector=p.locator('#place-inspector');
 assert.match(await inspector.innerText(),/落點未確認，不繪連線/);
 await p.locator('[data-field-row="transit-ferry-0"]').click();
 assert.match(await inspector.getByRole('heading').innerText(),/初始之島碼頭/);
 await p.locator('#world-q').fill('索尼爾');
 await p.locator('[data-field-row="transit-capital-0"]').click();
 assert.match(await inspector.getByRole('heading').innerText(),/索利爾碼頭/);
 assert.match(await inspector.innerText(),/碼頭約略位置/);
 await p.locator('#world-q').fill('');
 await p.locator('[data-field-row="transit-desert-1"]').click();
 assert.equal(await p.locator('.wf-connection.is-active').getAttribute('data-connection'),'desert');assert.equal(await p.locator('.wf-connection.is-muted').count(),3);
 await p.locator('[data-map-action=reset]').click();await p.locator('.world-stage').scrollIntoViewIfNeeded();
 const line=p.locator('[data-connection="capital"] .connection-hit');const pt=await line.evaluate(l=>{const a=l.getPointAtLength(l.getTotalLength()*.48).matrixTransform(l.getScreenCTM());return [a.x,a.y]});await p.mouse.click(...pt);
 assert.equal(await p.locator('.wf-connection.is-active').getAttribute('data-connection'),'capital');
 await p.locator('.inspector-close').click();assert.equal(await p.locator('.wf-connection.is-muted').count(),0);assert.deepEqual(errors,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log('PASS',width,'four paired routes, unknown arrival, list and dashed-line selection, clear');await p.close();
 }}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
