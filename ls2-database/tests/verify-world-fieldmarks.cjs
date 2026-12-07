'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html?preview=terrain-1';
const out=process.env.LS2_ATLAS_QA||process.env.LS2_QA;
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[],$=q=>p.locator(q);
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  const pin=id=>$('[data-field="'+id+'"]'),inspect=$('#place-inspector'),go=async hash=>{await p.goto(base+hash);await $('.world-stage').waitFor();await $('.world-image').evaluate(el=>el.decode());},island=$('.world-regions a').filter({hasText:'初始之島'}),main=$('.world-regions a').filter({hasText:'主大陸'});
  const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const names=await (async()=>{
   await go('#/maps');assert.match(await pin('transit-hut-1').innerText(),/傳送/);
   const needle=$('.world-stage .warp-glyph[data-anchor-field="transit-hut-1"]');
   assert.equal(await $('.world-stage .warp-glyph').count(),1);assert.ok((await needle.boundingBox()).height>=30);
   await p.setViewportSize({width:560,height:930});await settle();await $('.world-stage').screenshot({path:path.join(out,'portal-on-starting-island.png')});
   await needle.click();assert.match(await inspect.innerText(),/小屋.*目的地地標/s);
   await p.getByRole('link',{name:'傳送與交通'}).click();await settle();assert.match(p.url(),/layer=transit&mark=transit-hut-1/);
   await p.getByRole('link',{name:'傳送與交通'}).click();assert.ok(await inspect.isVisible());
   await p.setViewportSize({width:1280,height:900});
   await inspect.getByRole('link',{name:/地圖定位出發地/}).click();await inspect.getByText(/座標用途未確認/).waitFor();assert.match(await inspect.innerText(),/座標用途未確認/);assert.ok(await pin('transit-hut-0').isVisible());
   assert.match(await inspect.innerText(),/440.*577/);assert.match(await $('.world-regions [aria-current]').innerText(),/葛利尼亞/);
   const transports=new Set();
   for(const region of [main,island]){await region.click();await settle();for(const id of await $('.wf-pin[data-field^="transit-"]').evaluateAll(ns=>ns.map(n=>n.dataset.field)))transports.add(id.split('-')[1]);}
   assert.equal(transports.size,8);assert.equal(await pin('transit-maze-1').count(),0);
   await $('.wf-start').click();assert.match(await inspect.innerText(),/東 782\s+南 1233（約）.*王宮內.*二轉神官.*室內座標尚未確認/s);assert.match(await pin('sand-clock-start').innerText(),/砂時鐘起點/);
   await p.screenshot({path:path.join(out,'world-clock-start.png')});
   assert.equal(await $('.wf-pin').count(),1);const teachers=new Set(),seen={};for(const [key,region] of [['grenia',main],['londinia',island]]){await region.click();await $('.wf-all-marks').check();await settle();seen[key]=await $('.wf-pin').evaluateAll(ns=>ns.map(n=>n.dataset.field));for(const id of seen[key].filter(k=>k.startsWith('mentor-')))teachers.add(id.split('-')[1]);}
   assert.equal(teachers.size,19);assert.ok(seen.grenia.includes('transit-ruine-0'));
   await pin('mentor-mage-island').click();await inspect.getByRole('link',{name:/傳送點的目的地/}).click();await inspect.getByRole('link',{name:/二轉接駁說明/}).click();
   assert.equal(await $('[data-geo-region=island]').getAttribute('aria-pressed'),'true');assert.equal(await $('[data-link-pin="hut:1"]').getAttribute('aria-pressed'),'true');
   return teachers;
  })();
  await go('#/maps?region=grenia');assert.ok(await pin('transit-ruine-0').isVisible());await pin('transit-ruine-0').click();
  assert.match(await inspect.innerText(),/585.*498/s);assert.match(await inspect.innerText(),/抵達位置未確認/);
  await p.reload();await inspect.waitFor();assert.match(await inspect.innerText(),/魯伊涅傳送陣/);
  await $('.inspector-close').click();assert.ok(!p.url().includes('mark='));
  await $('#world-q').fill('沙鐘');await $('.world-find button').click();assert.match(await inspect.innerText(),/砂時鐘任務/);
  await $('#world-q').fill('');await $('#world-kind').selectOption('village');assert.equal(await $('.wf-pin').count(),0);await $('#world-kind').selectOption('');
  for(const width of [320,390,1280]){
   await p.setViewportSize({width,height:width===1280?900:740});
   for(const layer of ['all','transit','quest']){
    await go('#/maps?region=grenia'+(layer==='all'?'':'&layer='+layer));await $('[data-map-action=reset]').click();await settle();
    const geometry=await p.evaluate(()=>{const rects=[...document.querySelectorAll('.wf-pin')].map(n=>n.getBoundingClientRect()),stage=document.querySelector('.world-stage').getBoundingClientRect();
     return {overlap:rects.some((a,i)=>rects.slice(i+1).some(b=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5)),clip:rects.some(a=>a.left<stage.left-1||a.right>stage.right+1||a.top<stage.top-1||a.bottom>stage.bottom+1),overflow:document.documentElement.scrollWidth>innerWidth};});
    assert.deepEqual(geometry,{overlap:false,clip:false,overflow:false},width+' '+layer);
    if(layer==='all')await pin('transit-ruine-0').click();else if(layer==='quest')await pin('sand-clock-start').click();else await pin('transit-maze-0').click();
    assert.ok(await inspect.isVisible());
    if(width===390&&layer==='all')await $('.world-stage').screenshot({path:path.join(out,'mainland-mobile.png')});
   }
  }
  await p.goto(base+'#/entry/quest-explorer?station=mage&region=mainland');const jump=$('#mentor-jump'),old=await jump.inputValue();
  await $('[data-geo-extra="quest-start"]').click();assert.match(await $('.mg-transit-reader').innerText(),/不計入拜訪次數/);
  await $('.mg-back').click();assert.equal(await jump.inputValue(),old);
  await $('[data-geo-warp="ruine:0"]').click();assert.match(await $('.mg-link-detail').innerText(),/585.*498/s);await $('.mg-back').click();
  assert.equal(await jump.inputValue(),old);assert.equal(await $('.mg-pin[data-geo-pin]').count(),17);assert.deepEqual(errors,[]);
  console.log('PASS: from ordinary #/maps, visible warp/quest markers, 8 transit connections, '+names.size+' distinct mentors, shared and disputed markers, unknown destinations not pinned, quest start never counts as a visit, region switch/search/refresh, desktop + 320/390px.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
