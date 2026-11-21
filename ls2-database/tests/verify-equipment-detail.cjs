'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const qa=process.env.LS2_QA??'C:/Users/User/AppData/Local/LifeStorm2 research/browser-qa';
const {chromium}=require(path.join(qa,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),out=process.env.LS2_EQUIPMENT_QA??path.join(qa,'pstack-equipment-20261118');
fs.mkdirSync(out,{recursive:true});
const views=[
 {name:'index',file:'index.html',route:id=>'#/entry/'+id,body:'.catalogue-item-leaf',values:'.catalogue-item-values',raw:'.original-fields',supplementary:'.equipment-supplementary'},
 {name:'atlas-entry',file:'atlas-preview.html',route:id=>'#/entry/'+id,body:'.catalogue-item-leaf',values:'.catalogue-item-values',raw:'.original-fields',supplementary:'.equipment-supplementary'},
 {name:'atlas',file:'atlas-preview.html',route:id=>'#/catalogue/equipment?entry='+id,body:'#inspector .entry-body',values:'#inspector .entry-values',raw:'#inspector details:not(.equipment-supplementary):has(.original-values)',supplementary:'#inspector .equipment-supplementary'}
];
const cases=[
 ['wood-staff','ATK+2 MP+40','50G'],['pine-staff','ATK+3 MP+30 HP+10','300G'],['long-sword','ATK +32','1,000 G'],
 ['weapon-sword-1fb4c682b5','未記錄','未記錄'],['small-blade','ATK+14','非賣品'],
 ['weapon-claw-48470b701e','攻+170防-10血+40，追加：自動回復 DC增加','非賣品']
];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const checks=[],errors=[],remote=[];const pass=name=>{checks.push(name);console.log('PASS '+name);};
 try{
  const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>errors.push(r.url()));p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const go=async(v,id)=>{await p.goto(pathToFileURL(path.join(root,v.file)).href+v.route(id));await p.locator(v.values).waitFor();await settle();};
  const primary=async v=>p.locator(v.values+' dd').allInnerTexts();
  for(const v of views){
   for(const [id,ability,price] of cases){
    await go(v,id);assert.deepEqual(await primary(v),[ability,price],v.name+' '+id);
    assert.equal(await p.locator(v.raw).evaluate(e=>e.open),false);
    if(['wood-staff','pine-staff','long-sword'].includes(id))assert.equal(await p.locator(v.supplementary).count(),0);
   }
  }
  pass('兩個網站入口及圖鑑側欄顯示各自能力／價格；多能力、非賣品、缺資料與特殊附註完整保留');
  for(const v of views){
   await go(v,'wood-staff');
   const snapshot=await p.evaluate(()=>JSON.stringify(LS2.records.find(r=>r.id==='wood-staff')));
   await p.locator(v.raw+' summary').focus();await p.keyboard.press('Enter');
   assert.equal(await p.locator(v.raw).evaluate(e=>e.open),true);
   const raw=await p.locator(v.raw).innerText();for(const text of ['ATK+2 MP+40','ATK +2','MP +40','50 G'])assert.ok(raw.includes(text),v.name+' raw '+text);
   await p.locator(v.raw+' summary').focus();await p.keyboard.press('Space');assert.equal(await p.locator(v.raw).evaluate(e=>e.open),false);
   const sources=p.locator(v.name==='atlas'?'#inspector .sources a':'.evidence li a');
   const actual=await sources.evaluateAll(as=>as.map(a=>a.href));
   const expected=await p.evaluate(()=>[...new Set(LS2.records.find(r=>r.id==='wood-staff').sources.map(id=>LS2.sources[id].url))]);assert.deepEqual(actual,expected);
   assert.equal(await p.evaluate(()=>JSON.stringify(LS2.records.find(r=>r.id==='wood-staff'))),snapshot);
  }
  pass('完整原表數值與來源仍可展開；Enter／Space 可操作，渲染不改寫原記錄');
  for(const v of views){
   await go(v,'wood-staff');
   await p.evaluate(()=>{
    const r=LS2.records.find(r=>r.id==='wood-staff');r.facts=[['攻擊','ATK +2'],['魔法力','MP +40'],['舊記價格','50 G'],['攻擊','ATK+20'],['防禦','ATK+2'],['魔法力','MP-40'],['舊記價格','51 G'],['原表價格','50 USD'],['重量','未記錄'],['追加效果','按舊表保留，待核']];r.status='partial';r.note='這是測試用的差異提示。';
   });
   await p.evaluate(hash=>location.hash=hash,v.route('pine-staff'));await settle();await p.evaluate(hash=>location.hash=hash,v.route('wood-staff'));await settle();
   assert.deepEqual(await primary(v),['ATK+2 MP+40','50G']);
   assert.match(await p.locator(v.body).innerText(),/確切數值未確認/);
   await p.locator(v.supplementary+' summary').click();
   const extras=await p.locator(v.supplementary+' dl>div').allInnerTexts();
   assert.equal(extras.length,7);for(const text of ['ATK+20','ATK+2','MP-40','51 G','50 USD','未記錄','按舊表保留，待核'])assert.ok(extras.some(x=>x.includes(text)),v.name+' '+text);
   assert.ok(await p.locator(v.supplementary).isVisible());assert.match(await p.locator(v.body).innerText(),/資料未齊/);
   assert.ok(await p.getByText('這是測試用的差異提示。',{exact:true}).isVisible());
  }
  pass('不同數字、正負號、幣別、標籤不誤併；不認識欄位、未齊提示及來源差異直接可見');
  for(const v of views){
   await go(v,'long-sword');await p.evaluate(()=>{const r=LS2.records.find(r=>r.id==='long-sword');r.equipment.stats='ATK+33';r.equipment.price='1100G';});
   await p.evaluate(hash=>location.hash=hash,v.route('wood-staff'));await settle();await p.evaluate(hash=>location.hash=hash,v.route('long-sword'));await settle();
   assert.deepEqual(await primary(v),['ATK +32','1,000 G']);
   await p.locator(v.supplementary+' summary').click();
   const extras=await p.locator(v.supplementary).innerText();assert.match(extras,/ATK\+33/);assert.match(extras,/1100G/);
   await go(v,'long-sword');const vendor=p.locator(v.name==='atlas'?'#inspector .map-action':'.quick-target');assert.ok((await vendor.getAttribute('href')).includes('laran'));
   await go(v,'wood-staff');assert.equal(await p.locator(v.name==='atlas'?'#inspector .map-action':'.quick-target').count(),0);
  }
  pass('長劍保留既有格式與拉蘭定位；來源改值時並列差異，不為其他裝備猜商店');
  for(const v of views.slice(0,2)){
   await go(v,'weapon-sword-1fb4c682b5');assert.equal(await p.locator('.enlarge-image').count(),0);assert.match(await p.locator(v.body).innerText(),/暫無對應原圖/);
   assert.equal(await p.locator(v.body).evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);
   await go(v,'wood-staff');const trigger=p.getByRole('button',{name:'放大木杖圖片'});await trigger.click();assert.ok(await p.locator('#image-dialog').isVisible());await p.keyboard.press('Escape');assert.ok(await trigger.evaluate(e=>e===document.activeElement));
   await p.getByText('相關條目',{exact:true}).click();assert.ok(await p.locator('.relation-link').first().isVisible());
  }
  pass('缺原圖不留空白圖片欄；原圖放大／Escape／還原焦點及相關條目可用');
  for(const width of [320,390,768,1440]){
   await p.setViewportSize({width,height:width<650?844:1000});
   for(const v of views){for(const id of ['wood-staff','weapon-sword-1fb4c682b5','weapon-claw-48470b701e']){
    await go(v,id);await p.evaluate(async()=>{await document.fonts.ready;for(const i of document.images)if(i.checkVisibility())await i.decode().catch(()=>{});});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),v.name+' '+id+' '+width);
    const primaryBox=await p.locator(v.values).boundingBox();assert.ok(primaryBox.x>=0&&primaryBox.x+primaryBox.width<=width+1);
    if(width===390||width===1440)await p.screenshot({path:path.join(out,'equipment-'+v.name+'-'+id+'-'+width+'.png'),fullPage:true,animations:'disabled'});
   }}
  }
  pass('320／390／768／1440px 的詳情及側欄無水平溢出，缺圖及長能力文字仍完整可讀');
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);pass('本機實際頁面零非預期 JS／資源載入錯誤及遠端請求');
  fs.writeFileSync(path.join(out,'equipment-detail-results.json'),JSON.stringify({checks,errors,remote},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
