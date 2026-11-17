'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=process.env.LS2_ATLAS_URL??pathToFileURL(path.join(root,'atlas-preview.html')).href;
const out=process.env.LS2_ATLAS_QA??path.join(process.env.LS2_QA,'equipment-temple');
fs.mkdirSync(out,{recursive:true});
global.window=global;
for(const f of ['data','catalogues','enrich','media','magic-stones','archive-findings','equipment-filters','temple-map-data','temple-route-data'])require('../'+f+'.js');
const {LS2EquipmentFilters:filters,LS2TempleMaps:temple,LS2TempleRoutes:traces,LS2}=global;
assert.deepEqual(temple.map(x=>x.id),Array.from({length:10},(_,i)=>1300+i));
assert.deepEqual(traces.floors.map(x=>x.id),temple.map(x=>x.id));
for(const m of temple){
 assert.ok(m.evidence.wallContrast>m.evidence.nextContrast+.3);
 assert.ok(m.evidence.groundTiles<m.evidence.totalTiles);
 for(const layer of [m.archive,m.terrain]){
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,layer.src))).digest('hex'),layer.sha256);
 }
 const hits=temple.filter(x=>x.archive.src===m.archive.src||x.terrain.src===m.terrain.src);
 assert.equal(hits.length,1);
 const r=traces.floors[m.floor-1];
 assert.equal(r.sourceSha256,m.archive.sha256);
 assert.equal(r.readerSha256,m.terrain.sha256);
 assert.equal(r.datSha256,m.evidence.sourceDatSha256);
 assert.ok(r.contrast>1.7&&r.contrast>r.oneCellOffsetContrast+.2);
 assert.ok(r.walking.length>0&&r.shownLength/r.sourceLength<.5&&r.skipped.missing>0);
 const [cx,cy,sx,sy]=r.transform;
 let previous=-2;
 for(const s of r.walking){
  assert.equal(s.gap,false);
  assert.ok(s.fromSample>previous+1&&s.toSample>s.fromSample);
  assert.equal(s.points.length,s.source.length);
  previous=s.toSample;
  for(let i=0;i<s.points.length;i++){
   const [x,y]=s.points[i],[u,v]=s.source[i];
   assert.ok(x>0&&x<m.terrain.width&&y>0&&y<m.terrain.height);
   assert.ok(Math.abs(u-(cx+sx*((x*6-128)/32-99)))<.002);
   assert.ok(Math.abs(v-(cy+sy*((y*6-2478)/23.5)))<.002);
  }
 }
}
assert.ok(traces.floors[0].exitDeviation>50);
assert.equal(traces.floors.reduce((n,r)=>n+r.walking.length,0),42);
const byId=new Map(LS2.records.map(x=>[x.id,x]));
assert.equal(filters.fields({equipment:{price:'非売品'}}).price,'not-for-sale');
assert.equal(filters.fields({equipment:{price:null}}).amount,null);
assert.equal(filters.fields({equipment:{price:'30,000 G',stats:'ATK +134'}}).amount,30000);
assert.equal(filters.fields({equipment:{price:'30,000 G',stats:'ATK +134'}}).attack,134);

(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1516,height:990},reducedMotion:'reduce'});
  p.setDefaultTimeout(10000);
  const errors=[],external=[];
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8766/'))external.push(r.url());});
  const layout=p.locator('#atlas-home'),equipment=p.locator('#equipment-filters'),rows=layout.locator('#records [data-entry]');
  const readRows=async()=>(await rows.evaluateAll(all=>all.map(a=>a.dataset.entry))).map(id=>byId.get(id));
  async function shot(name){
   await p.evaluate(async()=>{await document.fonts.ready;const img=document.querySelector('#map-image');const src=img?.getAttribute('href');if(src){const preload=new Image();preload.src=src;await preload.decode();}window.scrollTo(0,0);});
   await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  }
  await p.goto(url+'#/catalogue/equipment?page=3&entry=weapon-bow-77735a0b8d');await layout.locator('#inspector h2').waitFor();
  assert.equal(await layout.locator('.result-count').innerText(),'284 筆條目');
  await equipment.getByRole('button',{name:'弓',exact:true}).click();
  assert.equal(await layout.locator('.result-count').innerText(),'33 筆條目');
  assert.equal(new URL(p.url()).hash,'#/catalogue/equipment?family=bow');
  await equipment.getByLabel('色階').selectOption('purple');
  assert.equal(await layout.locator('.result-count').innerText(),'5 筆條目');
  assert.ok((await readRows()).every(r=>r.equipment.family==='弓'&&r.equipment.tier==='紫色'));
  await equipment.getByLabel('排序').selectOption('attack-desc');
  const atk=(await readRows()).map(r=>filters.fields(r).attack??-Infinity);
  assert.deepEqual(atk,atk.toSorted((a,b)=>b-a));
  await p.reload();assert.equal(await equipment.getByLabel('色階').inputValue(),'purple');
  await rows.first().click();
  assert.match(new URL(p.url()).hash,/family=bow.*tier=purple.*attack-desc.*entry=/);
  await shot('equipment-filter-desktop');
  await p.goBack();await equipment.getByRole('button',{name:'弓',exact:true}).waitFor();
  assert.equal(await equipment.getByLabel('排序').inputValue(),'attack-desc');
  await equipment.getByRole('button',{name:'重設篩選'}).click();
  await equipment.getByLabel('價格記錄').selectOption('listed');
  await equipment.getByLabel('排序').selectOption('price-asc');
  const amounts=(await readRows()).map(r=>filters.fields(r).amount);
  assert.ok(amounts.every(a=>a!==null));assert.deepEqual(amounts,amounts.toSorted((a,b)=>a-b));
  await equipment.getByLabel('價格記錄').selectOption('not-for-sale');
  assert.ok((await readRows()).every(r=>filters.fields(r).price==='not-for-sale'));
  await equipment.getByRole('button',{name:'任務道具',exact:true}).click();
  assert.equal(await rows.count(),0);
  await layout.getByRole('button',{name:'清除篩選',exact:true}).click();
  assert.equal(await layout.locator('.result-count').innerText(),'284 筆條目');
  await p.setViewportSize({width:390,height:844});
  await equipment.getByRole('button',{name:'任務道具',exact:true}).click();
  assert.equal(await rows.count(),9);assert.ok((await readRows()).every(r=>r.tag==='任務道具'));
  await shot('equipment-filter-mobile');
  await p.setViewportSize({width:320,height:760});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  console.log('PASS 裝備分類、色階、原表價格及排序可組合，網址／返回保留；未知價不當 0');

  await p.setViewportSize({width:1516,height:990});
  await p.goto(url+'#/maps/b2-west?from=londinia&place=manor');
  await p.locator('#map-id').getByText('1001.dat').waitFor();
  assert.ok(await p.locator('path.route-top').count()>0);
  await p.getByRole('link',{name:/睇其他地圖/}).click();
  await p.locator('.temple-grid a').first().waitFor();
  assert.equal(await p.locator('.temple-grid a').count(),10);
  assert.equal(await p.locator('.maps-grid a').count(),6);
  await p.locator('.temple-grid a').first().click();
  await p.locator('#map-id').getByText('1300.dat').waitFor();
  const stage=p.locator('#stage'),map=p.locator('#map-image'),atlas=p.locator('.atlas-source-maps');
  const red=p.locator('#route-layer path.route-top'),toggle=p.getByRole('button',{name:'顯示對位紅線'});
  assert.equal(await map.getAttribute('href'),'assets/temple/1300.webp');
  assert.equal(await red.count(),4);
  assert.match(await p.locator('#notice').innerText(),/黃線終點同文字攻略出口座標有出入/);
  await toggle.focus();await toggle.press('Space');
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  assert.equal(await red.first().isVisible(),false);
  await toggle.press('Space');assert.equal(await red.first().isVisible(),true);
  await p.getByRole('button',{name:'攻略原圖',exact:true}).click();
  assert.equal(await map.getAttribute('href'),'assets/temple/b1.gif');
  assert.equal(await p.locator('#pins button').count(),0);
  assert.equal(await red.count(),0);
  assert.equal(await toggle.isVisible(),false);
  await shot('temple-guide-desktop');
  const before=await p.locator('#map-svg').getAttribute('viewBox');
  await stage.focus();await stage.press('+');
  const zoomed=await p.locator('#map-svg').getAttribute('viewBox');
  assert.notEqual(zoomed,before);
  const plot=await stage.boundingBox();await p.mouse.move(plot.x+plot.width/2,plot.y+plot.height/2);await p.mouse.down();await p.mouse.move(plot.x+plot.width/2+90,plot.y+plot.height/2+30,{steps:5});await p.mouse.up();
  assert.notEqual(await p.locator('#map-svg').getAttribute('viewBox'),zoomed);
  await p.getByRole('button',{name:'Reader 底圖',exact:true}).click();
  assert.equal(await atlas.getAttribute('data-map-layer'),'terrain');
  assert.equal(await map.getAttribute('href'),'assets/temple/1300.webp');
  assert.equal(await red.count(),4);
  assert.match(await p.locator('#notice').innerText(),/缺格、遮住或對唔準/);
  await shot('temple-reader-desktop');
  await p.locator('#next').click();
  await p.waitForURL(u=>u.hash==='#/maps/temple-b2');
  assert.equal(await map.getAttribute('href'),'assets/temple/1301.webp');
  await p.goBack();await p.waitForURL(u=>u.hash==='#/maps/temple-b1');
  await p.locator('#map-id').getByText('1300.dat').waitFor();
  await p.setViewportSize({width:390,height:844});
  await p.locator('#floor-select').selectOption('temple-b10');
  await p.waitForURL(u=>u.hash==='#/maps/temple-b10');
  assert.equal(await p.locator('#next').isDisabled(),true);
  assert.equal(await red.count(),4);
  await shot('temple-b10-reader-phone');
  await p.getByRole('button',{name:'攻略原圖',exact:true}).click();
  assert.equal(await map.getAttribute('href'),'assets/temple/b10.gif');
  assert.equal(await red.count(),0);
  for(const w of [320,390,768,1024]){
   await p.setViewportSize({width:w,height:840});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);
  }
  await p.setViewportSize({width:1024,height:840});
  await p.getByRole('button',{name:'Reader 底圖',exact:true}).click();
  for(const r of traces.floors){
   await p.evaluate(f=>{location.hash='#/maps/temple-b'+f;},r.floor);
   await p.locator('#map-id').getByText(r.id+'.dat').waitFor();
   assert.equal(await atlas.getAttribute('data-map-layer'),'terrain');
   assert.equal(await red.count(),r.walking.length);
   assert.equal(await p.locator('#route-layer .route-gap, #route-layer circle').count(),0);
   assert.deepEqual(await red.evaluateAll(x=>x.map(a=>a.getAttribute('d'))),r.walking.map(s=>s.points.map((p,i)=>(i?'L':'M')+p.join(',')).join(' ')));
   assert.match(await p.locator('.map-key').innerText(),new RegExp('已對位 '+r.walking.length+' 段'));
   await p.getByRole('button',{name:'攻略原圖',exact:true}).click();
   assert.equal(await red.count(),0);
   assert.equal(await map.getAttribute('href'),'assets/temple/b'+r.floor+'.gif');
   await p.getByRole('button',{name:'Reader 底圖',exact:true}).click();
  }
  const dimensions=await p.evaluate(async()=>{
   const records=window.LS2TempleMaps;
   return Promise.all(records.flatMap(r=>[r.archive,r.terrain].map(async layer=>{
    const img=new Image();img.src=layer.src;await img.decode();
    return img.naturalWidth===layer.width&&img.naturalHeight===layer.height;
   })));
  });
  assert.deepEqual(dimensions,Array(20).fill(true));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const fallback=await b.newPage();
  await fallback.route('**/assets/temple/1309.webp',r=>r.abort());
  await fallback.goto(url+'#/maps/temple-b10');
  await fallback.locator('#map-error').waitFor();
  assert.equal(await fallback.locator('#route-layer .route-top').first().isVisible(),false);
  await fallback.getByRole('button',{name:'攻略原圖',exact:true}).click();
  await fallback.locator('#map-error').waitFor({state:'hidden'});
  assert.equal(await fallback.locator('#map-image').getAttribute('href'),'assets/temple/b10.gif');
  await fallback.close();
  console.log('PASS B1–B10 共 42 段資料對位紅線；原圖無覆蓋、缺段不相連、鍵盤開關、拖移／縮放、手機切層及底圖失敗備用正常');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
