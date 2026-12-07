/* World → village/entrance crop or dungeon → world; no invented interiors. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
const out=path.join(process.env.LS2_QA,'world-v5');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const checks=[],errors=[],remote=[];let expectedFailure=false;
 const check=name=>{checks.push(name);console.log('PASS '+name);};
 try{
  const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!expectedFailure)errors.push(r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url());});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const go=async route=>{await p.goto(url+'#/'+route);await settle();await p.locator('h1').waitFor();if(await p.locator('.world-image').count())await p.locator('.world-image').evaluate(i=>i.decode());};
  await go('maps');
  const info=await p.evaluate(()=>({data:LS2WorldData,ids:LS2World.records.map(r=>r.id),facts:LS2.records.length,
   positions:LS2World.records.map(r=>{const local=LS2WorldData.places[r.id];return {id:r.id,xy:r.xy,px:LS2World.project(local,r.xy),srcXY:local.xy};})}));
  assert.equal(info.facts,394);assert.equal(info.ids.length,83);assert.equal(Object.keys(info.data.regions).length,2);
  for(const asset of [...Object.values(info.data.regions),...Object.values(info.data.places)]){
   const bytes=fs.readFileSync(path.join(root,asset.src));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),asset.sha256);
   assert.ok([400,1600].includes(asset.mapId));assert.ok(asset.sourceSha256.length===64);
  }
  for(const r of info.positions){assert.deepEqual(r.xy,r.srcXY);const a=info.data.places[r.id];assert.ok(r.px[0]>=0&&r.px[0]<=a.width&&r.px[1]>=0&&r.px[1]<=a.height);assert.equal(a.kind,'world-crop');}
  const failures=await p.evaluate(async()=>{const all=[...Object.values(LS2WorldData.regions),...Object.values(LS2WorldData.places)];const bad=[];for(const a of all){const i=new Image();i.src=a.src;try{await i.decode();if(i.naturalWidth!==a.width||i.naturalHeight!==a.height)bad.push(a.src);}catch{bad.push(a.src);}}return bad;});
  assert.deepEqual(failures,[]);check('兩張大地圖、83 張有效地面局部圖：85 圖檔雜湊與解碼、來源圖號及 XY 投影一致');
  await p.locator('.world-regions a').filter({hasText:'葛利尼亞'}).click();await settle();assert.ok(p.url().includes('region=grenia'));assert.match(await p.locator('.world-image').getAttribute('src'),/grenia/);
  assert.match(await p.locator('.world-count').innerText(),/^67 /);await p.goBack();await settle();assert.match(await p.locator('.world-count').innerText(),/^16 /);
  await p.locator('.world-more summary').click();await p.locator('.world-route-list[href="#/maps/routes"]').click();await settle();assert.equal(await p.locator('.map-preview').count(),6);await p.goBack();await settle();assert.equal(await p.locator('.world-stage').count(),1);
  check('大地圖地區切換、地點數量、返回及獨立樓層列表');
  await p.locator('#world-q').fill('菲爾那');await p.locator('.world-find button').click();await settle();
  const pin=p.locator('.world-pin[data-world-id=firna]');assert.equal(await pin.count(),1);assert.equal(await pin.getAttribute('href'),'#/maps/place-firna');
  await pin.click();await settle();assert.match(p.url(),/place-firna$/);assert.equal(await p.locator('h1').innerText(),'菲爾那村');assert.match(await p.locator('.world-local-info').innerText(),/室內圖未配對/);
  assert.equal(await p.locator('.world-image').getAttribute('src'),'assets/world/firna.webp');
  await p.locator('.world-local-info a[href="#/entry/firna"]').click();await settle();assert.equal(await p.locator('h1').innerText(),'菲爾那村');
  await p.locator('.world-record-cta').click();await settle();assert.match(p.url(),/place-firna$/);
  await p.locator('.world-return').click();await settle();assert.match(p.url(),/region=londinia/);assert.equal(await p.locator('.world-stage').count(),1);
  check('直接撳地圖村落 → 專屬地面局部圖 → 條目 → 返回大地圖，不冒充室內圖');
  await p.locator('#world-q').fill('冒險道場');await p.locator('.world-find button').click();await settle();
  await p.locator('.world-pin[data-world-id=dojo]').click();await settle();
  assert.match(await p.locator('.world-inspector').innerText(),/冒險師匠太鼓判/);assert.equal(await p.locator('#map-id').count(),0);
  await p.getByRole('link',{name:'查看 B1 西側路線',exact:true}).click();await settle();assert.equal(await p.locator('#map-id').innerText(),'1003.dat');assert.match(p.url(),/from=londinia/);
  await p.locator('#next').click();await settle();assert.equal(await p.locator('#map-id').innerText(),'1001.dat');assert.match(p.url(),/place=dojo/);
  await p.locator('.page-head a').click();await settle();assert.match(p.url(),/focus=dojo/);assert.equal(await p.locator('.world-stage').count(),1);
  await p.locator('#world-q').fill('古老的洋館');await p.locator('.world-find button').click();await settle();await p.locator('.world-pin[data-world-id=manor]').click();await settle();assert.equal(await p.locator('#map-id').innerText(),'499.dat');
  await go('maps/sea-tunnel?from=grenia&place=landfall');assert.match(await p.locator('.page-head a').getAttribute('href'),/region=grenia/);assert.match(await p.locator('.world-route-notice').innerText(),/由大陸端/);
  await go('maps/sea-tunnel?from=londinia&place=manor');assert.match(await p.locator('.page-head a').getAttribute('href'),/region=londinia/);
  check('道場從大地圖先顯示前置和直達 B1；其他既有入口正常；切樓層保留來源大地圖');
  await go('maps/place-mine');assert.match(await p.locator('.world-local-info').innerText(),/內部圖未確認/);assert.equal(await p.locator('.world-local-info .primary').count(),0);
  await go('maps/place-dojo');assert.match(await p.locator('.world-local-info').innerText(),/完成冒險道場後/);
  await go('maps/place-pike');assert.match(await p.locator('.world-local-info').innerText(),/確切座標尚未確認/);
  await go('maps/place-reincarnation');assert.match(await p.locator('h1').innerText(),/找不到/);
  await go('maps?region=not-real');assert.match(await p.locator('h1').innerText(),/找不到/);
  check('未知室內圖、道場前置條件、衝突座標明示；無座標或無效地區不補造地圖');
  await go('maps?region=grenia');await p.locator('[data-map-action=reset]').click();await settle();
  const cluster=p.locator('.world-pin.is-cluster').first();assert.ok(await cluster.count());await cluster.focus();await p.keyboard.press('Enter');await settle();assert.equal(await p.locator('.world-zoom').innerText(),'200%');
  await p.locator('[data-map-action=reset]').click();await p.locator('#world-kind').selectOption('village');await settle();
  assert.equal(await p.locator('.world-place-list li').count(),20);
  await p.locator('#world-q').fill('拉蘭');await p.locator('.world-find button').click();await settle();
  assert.equal(await p.locator('.world-place-list li').count(),1);assert.equal(await p.locator('.world-pin[data-world-id=laran]').count(),1);
  await p.locator('#world-q').fill('<script>找不到</script>');assert.equal(await p.locator('.world-pin').count(),0);assert.equal(await p.locator('.world-empty').count(),1);assert.equal(await p.locator('.world-place-list script').count(),0);
  check('密集圖示聚合可用鍵盤放大；地名／類型篩選、定位及安全空結果');
  await go('maps');await p.locator('[data-map-action=reset]').click();await p.locator('[data-map-action=in]').click();await settle();
  const before=await p.locator('.world-image').getAttribute('style');await p.locator('[data-map-action=right]').click();await settle();assert.notEqual(await p.locator('.world-image').getAttribute('style'),before);
  await p.locator('.world-stage').focus();await p.keyboard.press('0');assert.equal(await p.locator('.world-zoom').innerText(),'100%');await p.keyboard.press('+');assert.equal(await p.locator('.world-zoom').innerText(),'140%');
  const stage=await p.locator('.world-stage').boundingBox(),initial=await p.locator('.world-image').getAttribute('style');
  await p.mouse.move(stage.x+45,stage.y+60);await p.mouse.down();await p.mouse.move(stage.x+135,stage.y+95,{steps:6});await p.mouse.up();await settle();assert.notEqual(await p.locator('.world-image').getAttribute('style'),initial);
  const saved=await p.locator('.world-zoom').innerText();await p.locator('.world-more summary').click();await p.locator('.world-route-list[href="#/maps/routes"]').click();await p.goBack();await settle();assert.equal(await p.locator('.world-zoom').innerText(),saved);
  check('縮放／平移按鈕、鍵盤及滑鼠拖移正常；離開後返回保留視角');
  for(const width of [320,360,390,768,1024,1440]){
   await p.setViewportSize({width,height:width<650?844:1000});
   for(const [route,name] of [['maps','londinia'],['maps?region=grenia','grenia'],['maps/place-firna','firna'],['maps/place-laran','laran']]){
    await go(route);await p.locator('[data-map-action=reset]').click();await settle();
    const audit=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,
     tiny:[...document.querySelectorAll('.world-pin,[data-map-action]')].filter(e=>{const b=e.getBoundingClientRect();return b.width<24||b.height<24;}).length,
     ids:[...document.querySelectorAll('[id]')].map(e=>e.id),symbols:[...document.querySelectorAll('use')].map(e=>e.getAttribute('href')).filter(id=>!document.querySelector(id))}));
    assert.equal(audit.overflow,false,route+' '+width);assert.equal(audit.tiny,0);assert.equal(new Set(audit.ids).size,audit.ids.length);assert.deepEqual(audit.symbols,[]);
    if([390,768,1440].includes(width))await p.screenshot({path:path.join(out,name+'-'+width+'.png'),fullPage:true,animations:'disabled'});
   }
  }
  check('六種寬度世界／局部圖無溢出，圖示與控制有足夠點擊範圍，無重複 ID 或失效 SVG');
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await phone.goto(url+'#/maps');await phone.locator('.world-stage').scrollIntoViewIfNeeded();
  const cdp=await phone.context().newCDPSession(phone),box=await phone.locator('.world-stage').boundingBox(),x=box.x+box.width/2,y=box.y+80;
  const fingers=d=>[{x:x-d,y,id:1},{x:x+d,y,id:2}];await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(25)});
  for(const d of [35,45,60])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers(d)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.ok(parseInt(await phone.locator('.world-zoom').innerText())>130);await phone.close();
  check('手機雙指縮放有效，另有按鈕及鍵盤替代拖移');
  await go('maps');expectedFailure=true;await p.locator('.world-image').evaluate(i=>{i.src='assets/world/intentionally-missing-qa.webp';});await p.locator('.world-image-error').waitFor({state:'visible'});
  assert.ok(await p.locator('.world-place-list li a').count()>0);expectedFailure=false;
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);check('底圖失效有提示及列表備用；全程離線，無非預期 JS／資產錯誤');
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({passed:checks.length,checks,regions:2,localViews:83,errors,remote},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
