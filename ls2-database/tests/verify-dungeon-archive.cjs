'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=process.env.LS2_ATLAS_URL??pathToFileURL(path.join(root,'atlas-preview.html')).href;
const out=process.env.LS2_ATLAS_QA??path.join(process.env.LS2_QA,'dungeon-archive');
fs.mkdirSync(out,{recursive:true});
global.window=global;require('../dungeon-archive-data.js');
const {groups,missing}=LS2DungeonArchive, maps=groups.flatMap(g=>g.maps);
const pairing=JSON.parse(fs.readFileSync(path.join(root,'research/reader-dungeon-pairing.json'),'utf8'));
assert.equal(groups.length,22);
assert.equal(maps.length,79);
assert.equal(maps.filter(m=>m.marks==='route').length,3);
assert.equal(new Set(maps.map(m=>m.key)).size,maps.length);
assert.equal(missing.length,14);
assert.deepEqual(pairing.result,{dojo:'unconfirmed','lake-b2':'unconfirmed','lake-b4':'unconfirmed',mapsAdded:0});
assert.deepEqual(groups.find(g=>g.key==='lake').maps.map(m=>m.key),['archive-lake-1','archive-lake-2','archive-lake-3']);
assert.match(missing.find(m=>m.name==='冒險道場室內').note,/室內原圖及 Reader 圖號尚未確認/);
for(const m of maps){
 assert.match(m.url,/^https:\/\/omega\.idv\.tw\//);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,m.src))).digest('hex'),m.sha256);
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1516,height:990},reducedMotion:'reduce'});
  p.setDefaultTimeout(9000);
  const errors=[],external=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(new URL(url).origin))external.push(r.url());});
  async function snap(name){await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.checkVisibility()&&i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()));});await p.screenshot({path:path.join(out,name+'.png')});}
  async function go(hash,expect){await p.goto(url+'#'+hash);await p.locator(expect).waitFor();}
  await go('/maps?region=grenia','.world-stage');
  const world=p.locator('.world-stage'),readout=p.locator('.world-zoom'),img=world.locator('img');
  const pos=await world.boundingBox(), x=Math.round(pos.x+pos.width*.36),y=Math.round(pos.y+pos.height*.37);
  // Pass the pointer explicitly to browser-side math; the wheel has no modifiers.
  const at=()=>img.evaluate((el,[x,y])=>{const b=el.closest('.world-stage').getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(el).transform);return [(x-b.left-m.e)/m.a,(y-b.top-m.f)/m.d];},[x,y]);
  const original=await at(),scroll=await p.evaluate(()=>scrollY);
  assert.equal(await readout.innerText(),'100%');
  await p.mouse.move(x,y);await p.mouse.wheel(0,-135);
  await p.waitForFunction(()=>parseFloat(document.querySelector('.world-zoom').textContent)>100);
  assert.ok((await at()).every((n,i)=>Math.abs(n-original[i])<.03));
  assert.equal(await p.evaluate(()=>scrollY),scroll);
  await p.mouse.wheel(0,155);
  await p.waitForFunction(()=>document.querySelector('.world-zoom').textContent==='100%');
  await p.mouse.move(pos.x-12,y);await p.mouse.wheel(0,120);
  await p.waitForFunction(n=>scrollY>n,scroll);
  assert.equal(await readout.innerText(),'100%');
  await p.locator('#world-kind').selectOption('archive');
  assert.equal(await p.locator('.world-count').innerText(),'4 個');
  const south=p.locator('.world-place-list a[href*="archive-lake-1"]');
  await south.click();
  await p.waitForURL(/archive-lake-1\?from=grenia/);
  const viewer=p.locator('.atlas-guide-maps');await viewer.waitFor();
  assert.ok(await p.locator('.map-context a[href*="place-wind-grenia-709-850"]').isVisible());
  assert.match(await p.locator('.page-head a').getAttribute('href'),/region=grenia/);
  async function verifyLakeEvidence(){
   assert.equal(await viewer.locator('.route-top,.endpoint,.pin').count(),0);
   assert.match(await p.locator('.map-context').innerText(),/B2 威斯塔與索尼爾兩側的原圖均未尋獲/);
   const note=p.locator('#map-context details');assert.equal(await note.evaluate(el=>el.open),false);await note.locator('summary').click();
   assert.equal(await p.getByRole('link',{name:'下載 B2 路線查核'}).getAttribute('href'),'LifeStorm2-湖洞路線證據.md');
  }
  await verifyLakeEvidence();
  await viewer.locator('#next').click();
  await p.waitForURL(/archive-lake-2\?from=grenia/);
  await verifyLakeEvidence();
  await viewer.locator('#next').click();
  await p.waitForURL(/archive-lake-3\?from=grenia/);
  assert.deepEqual(await p.locator('.breadcrumb [aria-current]').allTextContents(),['湖的洞窟 · B3']);
  assert.equal(await viewer.locator('#map-image').getAttribute('href'),'assets/dungeon-archive/wind-mizuumi_3.gif');
  await verifyLakeEvidence();
  assert.match(await p.locator('.page-head p').innerText(),/B2、B4.*未確認對應的 Reader 底圖/);
  assert.equal(await p.locator('.map-context a[download]').count(),1);
  const download=p.waitForEvent('download');
  await p.getByRole('link',{name:'下載 B2 路線查核'}).click();
  const notes=await download;
  assert.equal(await notes.failure(),null);
  assert.match(fs.readFileSync(await notes.path(),'utf8'),/mizuumi_2s\.gif.*[\s\S]+mizuumi_2n\.gif/);
  const stage=viewer.locator('.stage'),sb=await stage.boundingBox();
  await p.mouse.move(sb.x+sb.width*.48,sb.y+sb.height*.47);await p.mouse.wheel(0,-145);
  await p.waitForFunction(()=>parseFloat(document.querySelector('#zoom-readout').textContent)>100);
  await viewer.locator('#zoom-reset').click();
  await p.mouse.move(1,1);await snap('lake-b3');
  console.log('PASS 普通滾輪對準游標／縮回，離開圖框繼續捲頁；大地圖湖洞直達攻略圖');
  await go('/maps/archive','#dungeon-q');
  const old=p.locator('.dungeon-list li'),q=p.locator('#dungeon-q');
  assert.equal(await old.count(),22);await snap('dungeon-directory');
  await p.locator('#dungeon-mark').selectOption('route');assert.equal(await old.count(),3);
  await old.first().locator('a').click();
  await p.waitForURL(/archive-govan-1/);
  assert.match(await viewer.locator('.map-key span').first().innerText(),/已對位 2 段/);
  await p.getByRole('button',{name:'攻略原圖',exact:true}).click();
  assert.equal(await viewer.locator('.route-top').count(),0);
  assert.equal(await viewer.locator('.map-key span').first().innerText(),'原圖紅線');
  await snap('govan');
  await go('/maps/archive','#dungeon-q');
  await q.fill('湖洞 B3');assert.equal(await old.count(),1);
  assert.equal(await old.first().locator('a').getAttribute('href'),'#/maps/archive-lake-3');
  await q.fill('梅洛');assert.equal(await old.count(),0);
  assert.ok(await p.locator('.dungeon-gaps').getByText('梅洛／梅洛烏洞窟',{exact:true}).isVisible());
  const decoded=await p.evaluate(async files=>{
   for(const m of files){const i=new Image();i.src=m.src;await i.decode();if(i.naturalWidth!==m.width||i.naturalHeight!==m.height)return m.src;}
   return null;
  },maps);
  assert.equal(decoded,null);
  for(const width of [320,390,768,1024,1516]){
   await p.setViewportSize({width,height:844});
   for(const [hash,expect] of [['/maps?region=grenia','.world-stage'],['/maps/archive','#dungeon-q'],['/maps/archive-gate-1','.atlas-guide-maps']]){
    await go(hash,expect);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,width+' '+hash);
   }
  }
  await p.setViewportSize({width:390,height:844});await go('/maps/archive-lake-3','.atlas-guide-maps');await snap('lake-mobile');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS 22 組、79 張原圖尺寸及雜湊；分類、別名／樓層搜尋、缺圖提示、手機不溢出，無外站載入');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
