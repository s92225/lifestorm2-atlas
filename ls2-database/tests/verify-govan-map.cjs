'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'),url=process.env.LS2_ATLAS_URL??pathToFileURL(path.join(root,'atlas-preview.html')).href;
const out=process.env.LS2_ATLAS_QA??path.join(process.env.LS2_QA,'govan');
fs.mkdirSync(out,{recursive:true});
global.window=global;
require('../dungeon-archive-data.js');require('../govan-map-data.js');
const g=LS2GovanMap,legacy=LS2DungeonArchive.groups.find(g=>g.key==='govan').maps[0];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
assert.equal(hash(legacy.src),g.evidence.archiveSha256);
assert.equal(hash(g.terrain.src),g.terrain.sha256);
assert.equal(g.id,9500);
assert.equal(g.evidence.filesScanned,472);
assert.deepEqual(g.evidence.geometryCandidates,[9500]);
assert.deepEqual(g.evidence.dimensions,[100,200]);
assert.ok(g.evidence.contrast['5-direct']>g.evidence.contrast['5-reverse']+.25);
assert.ok(g.evidence.contrast.regions.every(n=>n>.75));
assert.ok(g.evidence.shownLength/g.evidence.sourceLength>.25&&g.evidence.shownLength/g.evidence.sourceLength<.4);
assert.equal(g.walking.length,2);
assert.deepEqual(g.landmarks.map(m=>m.xy),[[52,71],[87,187]]);
for(const m of g.landmarks){
 const [e,s]=m.xy;
 assert.ok(m.terrain.every((v,i)=>Math.abs(v-[(32*(e+s)+128)/8,(23.5*(s-e)+2478)/8][i])<.001));
}
const [x0,y0,sx,sy]=g.evidence.fits['5-direct'];
let prev=-2;
for(const s of g.walking){
 assert.equal(s.gap,false);
 assert.ok(s.fromSample>prev+1&&s.toSample>s.fromSample);
 prev=s.toSample;
 assert.equal(s.points.length,s.source.length);
 for(let i=0;i<s.points.length;i++){
  const [x,y]=s.points[i],[u,v]=s.source[i];
  assert.ok(x>0&&x<g.terrain.width&&y>0&&y<g.terrain.height);
  assert.ok(Math.abs(u-(x0+sx*(x*8-128)/32))<.002);
  assert.ok(Math.abs(v-(y0+sy*(y*8-2478)/23.5))<.002);
 }
}

(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1516,height:1030},reducedMotion:'reduce'});
  const errors=[],external=[];
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(url).origin)external.push(r.url());});
  await p.goto(url+'#/maps/archive');
  await p.locator('#dungeon-q').fill('哥旺山脈');
  assert.equal(await p.locator('.dungeon-list li').count(),1);
  await p.locator('.dungeon-list li a').click();
  await p.waitForURL(/archive-govan-1/);
  const stage=p.locator('#stage'),map=p.locator('#map-image'),red=p.locator('#route-layer .route-top');
  const btn=p.getByRole('button',{name:'顯示對位紅線'}),pin=p.locator('.pin[data-role=gate]');
  const select=p.locator('.atlas-passage .mobile-select'),nav=p.locator('.atlas-passage .floor-rail');
  await stage.waitFor();
  async function shot(name){
   await p.evaluate(async()=>{await document.fonts.ready;const img=new Image();img.src=document.querySelector('#map-image').getAttribute('href');await img.decode();window.scrollTo(0,0);});
   await p.screenshot({path:path.join(out,name+'.png')});
  }
  assert.equal(await map.getAttribute('href'),legacy.src);
  assert.equal(await red.count(),1);
  assert.deepEqual([g.archiveWalking[0].points.at(0),g.archiveWalking[0].points.at(-1)],g.evidence.originalStrokeEnds);
  await p.getByRole('button',{name:'Reader 底圖',exact:true}).click();
  assert.equal(await map.getAttribute('href'),g.terrain.src);
  assert.ok(await p.locator('#map-id').getByText('9500.dat').isVisible());
  assert.equal(await nav.isVisible(),false);
  assert.deepEqual(await red.evaluateAll(e=>e.map(x=>x.getAttribute('d'))),g.walking.map(s=>s.points.map((p,i)=>(i?'L':'M')+p.join(',')).join(' ')));
  assert.equal(await p.locator('.route-gap,[data-next-floor]').count(),0);
  assert.equal(await p.locator('#pins .pin').count(),2);
  assert.match(await p.locator('#notice').innerText(),/無法對位的路段留白/);
  assert.match(await p.locator('#map-context').innerText(),/南座標相差一格/);
  const note=p.locator('#map-context details');assert.equal(await note.evaluate(el=>el.open),false);
  await note.locator('summary').click();assert.match(await note.innerText(),/東 1376、南 568.*東 1376、南 569/);await note.locator('summary').click();
  await shot('govan-reader-desktop');
  await btn.press('Space');assert.equal(await red.first().isVisible(),false);
  await btn.press('Space');assert.equal(await red.first().isVisible(),true);
  await pin.click();
  assert.equal(await pin.getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#zoom-readout').innerText(),'155%');
  assert.match(new URL(p.url()).hash,/archive-govan-1$/);
  await p.getByRole('button',{name:'攻略原圖',exact:true}).click();
  assert.equal(await map.getAttribute('href'),legacy.src);
  assert.equal(await red.count(),1);
  assert.equal(await btn.isVisible(),false);
  assert.equal(await p.locator('.map-key span').first().innerText(),'原圖紅線');
  await shot('govan-original-desktop');
  await p.getByRole('button',{name:'Reader 底圖',exact:true}).click();
  const box=await stage.boundingBox();
  await p.mouse.move(box.x+box.width*.62,box.y+box.height*.54);await p.mouse.wheel(0,-180);
  await p.waitForFunction(()=>parseFloat(document.querySelector('#zoom-readout').textContent)>100);
  await p.getByRole('button',{name:'重設地圖視角',exact:true}).click();
  assert.equal(await p.locator('#zoom-readout').innerText(),'100%');
  for(const width of [320,390,768,1024]){
   await p.setViewportSize({width,height:844});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.equal(await select.isVisible(),false);
   assert.ok(await p.getByRole('button',{name:'Reader 底圖',exact:true}).isVisible());
   assert.ok((await btn.boundingBox()).height>=44);
  }
  await p.setViewportSize({width:390,height:844});await shot('govan-reader-mobile');
  const gateLabel=await pin.locator('.pin-label').boundingBox(),controls=await p.locator('.map-controls').boundingBox();
  assert.ok(gateLabel.y+gateLabel.height<controls.y);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const fallback=await b.newPage();
  await fallback.route('**/assets/govan/9500.webp',r=>r.abort());
  await fallback.goto(url+'#/maps/archive-govan-1');
  await fallback.getByRole('button',{name:'Reader 底圖',exact:true}).click();
  await fallback.locator('#map-error').waitFor();
  assert.equal(await fallback.locator('.route-top').first().isVisible(),false);
  await fallback.getByRole('button',{name:'攻略原圖',exact:true}).click();
  await fallback.locator('#map-error').waitFor({state:'hidden'});
  assert.equal(await fallback.locator('#map-image').getAttribute('href'),legacy.src);
  await fallback.close();
  console.log('PASS 葛樊山脈：9500.dat 配對、雙圖層、2 段紅線、地標只定位、手機版、紅線開關及縮放');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
