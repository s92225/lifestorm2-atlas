'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=process.env.LS2_ATLAS_URL??pathToFileURL(path.join(root,'atlas-preview.html')).href;
const out=process.env.LS2_ATLAS_QA??path.join(process.env.LS2_QA,'griffin');
fs.mkdirSync(out,{recursive:true});
global.window=global;require('../griffin-map-data.js');
const {floors,maps}=LS2GriffinMaps;
assert.deepEqual(floors.map(f=>f.map),[1,2,3,2,1]);
assert.deepEqual(floors.map(f=>f.outbound.forward),[2,3,4,5,null]);
assert.deepEqual(floors.map(f=>f.inbound.forward),[null,null,null,null,null]);
assert.deepEqual(floors.map(f=>[f.inbound.xy,f.outbound.xy]),[
 [[8,6],[26,43]],[[39,41],[35,6]],[[26,8],[69,8]],[[71,4],[68,39]],[[57,31],[77,7]]
]);
for(const m of Object.values(maps))for(const layer of [m.archive,m.terrain]){
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,layer.src))).digest('hex'),layer.sha256);
}
for(const f of floors){
 assert.ok(f.inbound.labelOffsetPx<9);assert.ok(f.outbound.labelOffsetPx<9);
 if(f.outbound.forward)assert.equal(f.outbound.mark,floors[f.outbound.forward-1].inbound.mark);
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1516,height:990},reducedMotion:'reduce'});
  const errors=[],external=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(new URL(url).origin))external.push(r.url());});
  const viewer=p.locator('.atlas-griffin'),asset=viewer.locator('#map-image');
  const ref=(level)=>'/maps/archive-underwater-'+level;
  const nav=(level)=>p.waitForURL(u=>u.hash==='#'+ref(level));
  async function checks(level,layer){
   const f=floors[level-1],m=maps[f.map],img=m[layer];
   await p.waitForFunction(([layer, src])=>document.querySelector('.atlas-griffin')?.dataset.mapLayer===layer&&document.querySelector('.atlas-griffin #map-image')?.getAttribute('href')===src,[layer,img.src]);
   assert.equal(await viewer.locator('.pin').count(),2);
   assert.equal(await viewer.locator('.route-top,.route-under,.route-arrow').count(),0);
   assert.equal(await viewer.locator('.pin[data-next-floor]').count(),level===5?0:1);
   if(level<5)assert.equal(await viewer.locator('.pin[data-role=exit]').getAttribute('data-next-floor'),String(level+1));
   assert.equal(await viewer.locator('#floor-select option').count(),5);
   assert.equal(await viewer.locator('#floor-select').inputValue(),'archive-underwater-'+level);
   assert.match(await viewer.locator('#map-id').innerText(),m.shared.length===1?/B3 專用/:new RegExp('B'+m.shared[0]+'／B'+m.shared[1]+' 共用'));
   assert.match(await viewer.locator('#endpoints').innerText(),new RegExp('東 '+f.outbound.xy[0]+' · 南 '+f.outbound.xy[1]));
   assert.equal(await viewer.locator('#route-toggle').isVisible(),false);
   await p.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();},img.src);
   const point=await viewer.locator('.pin[data-role=exit]').evaluate(el=>[parseFloat(el.style.left),parseFloat(el.style.top)]);
   const [vx,vy,w,h]=(await viewer.locator('#map-svg').getAttribute('viewBox')).split(' ').map(Number);
   assert.ok(Math.abs(point[0]-(f.outbound[layer][0]-vx)*100/w)<.01);
   assert.ok(Math.abs(point[1]-(f.outbound[layer][1]-vy)*100/h)<.01);
  }
  async function capture(name){await p.evaluate(()=>document.fonts.ready);await p.mouse.move(1,1);await p.screenshot({path:path.join(out,name+'.png')});}
  await p.goto(url+'#/maps/archive');
  const row=p.locator('.dungeon-list a[href="#/maps/archive-underwater-1"]');
  await row.waitFor();
  assert.match(await row.innerText(),/5 層 · 3 張原圖/);
  assert.match(await p.locator('.page-head p').innerText(),/79 張原圖/);
  await row.click();await nav(1);await checks(1,'archive');await capture('griffin-b1-original');
  await viewer.locator('.pin[data-role=exit]').click();await nav(2);await checks(2,'archive');
  await viewer.getByRole('button',{name:'Reader 底圖'}).click();await checks(2,'terrain');await capture('griffin-b2-reader');
  for(const next of [3,4,5]){
   await viewer.locator('.pin[data-role=exit]').click();await nav(next);await checks(next,'terrain');
  }
  await viewer.locator('.pin[data-role=exit]').click();
  await nav(5);assert.equal(await viewer.locator('#next').isDisabled(),true);
  assert.match(await viewer.locator('#guidance').innerText(),/抵達位置尚未確認/);
  await p.goBack();await nav(4);await checks(4,'terrain');
  assert.match(await p.locator('.breadcrumb [aria-current]').innerText(),/B4/);
  await viewer.getByRole('button',{name:'攻略原圖'}).click();await checks(4,'archive');await capture('griffin-b4-original');
  console.log('PASS 3 張原圖＋3 張獨立 Reader 底圖；5 層及 4 個正向跳轉，B5 唔作地面跳轉，無路線覆蓋');
  for(const width of [320,390,768,1024,1516]){
   await p.setViewportSize({width,height:844});
   await p.goto(url+'#'+ref(3));await nav(3);await checks(3,'archive');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,width+' Griffin');
   if(width===390){
    await viewer.locator('#floor-select').selectOption('archive-underwater-5');await nav(5);await checks(5,'archive');
    await capture('griffin-b5-phone');
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.equal(await asset.getAttribute('href'),maps[3].archive.src);
  console.log('PASS 原書籤、返回、手機樓層選單、320–1516px 版面、標記位置及本機離線資產');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
