'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs'),{spawn}=require('node:child_process');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ls2-feedback-')),base='http://127.0.0.1:8766/ls2-database/atlas-preview.html';
 const proc=spawn(process.env.LS2_PYTHON||'python',['-B','deploy/feedback.py','serve','--port','18768','--store',tmp],{windowsHide:true});
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const api='http://127.0.0.1:18768/api/feedback';assert.equal((await fetch(api)).status,404);
  assert.equal((await fetch(api,{method:'POST',headers:{origin:'https://example.org'}})).status,403);
  for(const width of [390,1440]){
   const p=await b.newPage({viewport:{width,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
   await p.route('**/feedback.js*',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace(':8768/api',':18768/api')});});
   await p.goto(base+'#/entry/quest-explorer');assert.equal(await p.locator('.rank-journey li').count(),3);
   assert.equal(await p.locator('.mentor-viewer').count(),0);await p.locator('#mentor-goal').selectOption('bow');await p.locator('#mentor-goal').waitFor();
   const open=p.locator('.fb-launch');await open.click();await p.locator('.fb-pick').click();
   const target=p.locator('#mentor-title');await target.scrollIntoViewIfNeeded();const box=await target.boundingBox();await p.mouse.click(box.x+12,box.y+10);
   assert.match(await p.locator('.fb-page').innerText(),/已標記：選擇想學的第四項技能/);
   const msg='QA-only <guide> '+width;await p.locator('#fb-note').fill(msg);
   await p.route(api,r=>r.abort());await p.locator('.fb-send').click();await p.getByText('重新送出',{exact:true}).waitFor();assert.equal(await p.locator('#fb-note').inputValue(),msg);await p.unroute(api);
   await p.locator('.fb-send').click();await p.getByText(/站主已收到/).waitFor();const html=fs.readFileSync(path.join(tmp,'inbox.html'),'utf8');
   assert.ok(html.includes('QA-only &lt;guide&gt; '+width));assert.ok(fs.readFileSync(path.join(tmp,'feedback.md'),'utf8').includes(msg));
   const link=html.match(/href='([^']*feedbackPin=[^']+)'/)[1].replaceAll('&amp;','&');await p.goto(link);await p.locator('.fb-dot').waitFor();assert.ok(await p.locator('#mentor-goal').isVisible());
   await p.goto(base+'#/maps');await open.click();await p.locator('#fb-note').fill('whole page');await p.locator('.fb-send').click();await p.getByText(/站主已收到/).waitFor();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);await p.close();
   console.log('PASS',width,'guided quest, pin, retry, private receipt, exported marked link, whole-page feedback');
  }
 }finally{await b.close();proc.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
