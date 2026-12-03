'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const root=path.resolve(__dirname,'..'), url=process.env.LS2_ATLAS_URL??pathToFileURL(path.join(root,'atlas-preview.html')).href;
const out=process.env.LS2_ATLAS_QA??path.join(process.env.LS2_QA,'atlas-unified');
const asset=path.join(root,'assets/original/magic-stones');
const manifest=require(path.join(asset,'manifest.json'));
assert.equal(Object.keys(manifest.files).length,13);
for(const [name,[n,w,h,sha]] of Object.entries(manifest.files)){
 const b=fs.readFileSync(path.join(asset,name+'.gif'));
 assert.equal(b.length,n);assert.equal(b.readUInt16LE(6),w);assert.equal(b.readUInt16LE(8),h);
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),sha);
}
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await b.newPage({viewport:{width:1440,height:1060},reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const external=[],errors=[];
  p.on('request',r=>{if(r.url().match(/^https?:/)&&!r.url().startsWith(new URL(url).origin+'/'))external.push(r.url());});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  p.on('pageerror',r=>errors.push(r.message));
  const gem=p.locator('#catalogue-directory a[href="#/catalogue/magic-stones"]'), selection=p.locator('#inspector'), results=p.locator('.record');
  async function picture(name){
   await p.evaluate(async()=>{await document.fonts.ready;for(const img of document.querySelectorAll('#atlas-home img'))if(img.checkVisibility())await img.decode();});
   await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  }
  await p.goto(url);
  await gem.click();
  await p.waitForURL(/#\/catalogue\/magic-stones$/);
  await p.getByRole('heading',{name:'魔石',exact:true,level:1}).waitFor();
  assert.equal(await p.locator('#catalogue-title').innerText(),'魔石');
  assert.equal(await results.count(),13);
  assert.equal(await p.locator('.result-count').innerText(),'13 筆條目');
  assert.equal(await p.locator('#paging button').count(),0);
  const unique=await results.evaluateAll(async cards=>Promise.all(cards.map(async c=>{
    const i=c.querySelector('img');await i.decode();
    return [c.dataset.entry,i.getAttribute('src'),i.naturalWidth,i.naturalHeight];
  })));
  assert.deepEqual(unique.toSorted((a,b)=>a[0].localeCompare(b[0])),Object.entries(manifest.files).map(([id,[,w,h]])=>[id+'-gem','assets/original/magic-stones/'+id+'.gif',w,h]).toSorted((a,b)=>a[0].localeCompare(b[0])));
  await results.filter({hasText:'LIFE 魔石'}).click();
  assert.match(await selection.getByRole('region',{name:'取得方法'}).innerText(),/僧侶[\s\S]*索尼爾城魔法店/);
  console.log('PASS 獨立魔石篩選一次顯示 13 粒；對應 GIF 可解碼、尺寸與 SHA-256 吻合');
  await results.filter({hasText:'DEATH 魔石'}).click();
  let prices=selection.locator('details.stone-prices');
  assert.deepEqual(await prices.locator('dd strong').allTextContents(),['200,000 G','120,000 G','40,000 G']);
  assert.match(await selection.locator('.stone-methods').innerText(),/所需星數未確認/);
  const notes=selection.locator('.stone-notes');assert.equal(await notes.evaluate(e=>e.open),false);await notes.locator('summary').click();
  assert.match(await notes.innerText(),/商人 8 星[\s\S]*高於等級八/);
  assert.ok(await notes.locator('a[href*="lsbyu2"]').count());
  await p.evaluate(()=>scrollTo(0,Math.max(0,document.querySelector('.catalogue-library').offsetTop-32)));
  await picture('magic-stones-desktop');
  await p.reload();assert.equal(await selection.locator('h2').innerText(),'DEATH 魔石');
  await results.filter({hasText:'FORCE 魔石'}).click();
  assert.match(await selection.innerText(),/光、闇、龍、鷲[\s\S]*0 G 為表列值，不代表可免費購買/);
  await selection.getByText('相關條目',{exact:true}).click();
  await selection.getByRole('link',{name:'召喚卡的四塊石版',exact:true}).click();
  assert.equal(await selection.locator('h2').innerText(),'召喚卡的四塊石版');
  console.log('PASS 三種 DEATH 舊價分列；FORCE 四石版、原表 0 G 說明及相關條目可用');
  await p.goto(url+'#type=gem&q=53%2C83');
  assert.equal(await results.count(),1);assert.equal(await selection.locator('h2').innerText(),'AIR 魔石');
  await selection.getByRole('link',{name:'查看地下迷宮 B3 地圖',exact:true}).click();
  assert.equal(await p.locator('#map-id').innerText(),'1005.dat');
  await p.goBack();assert.equal(await selection.locator('h2').innerText(),'AIR 魔石');
  await p.goto(url+'#type=gem&q=275%2C265');
  assert.equal(await results.count(),1);assert.equal(await selection.locator('h2').innerText(),'ICE 魔石');
  await p.goto(url+'#q=轉移徽章');
  assert.equal(await selection.locator('h2').innerText(),'轉移之紋章');
  assert.match(await selection.innerText(),/B10/);
  await p.goto(url+'#q=言靈');
  assert.equal(await selection.locator('h2').innerText(),'言靈魔法');
  await p.goto(url+'#/coverage');await p.getByRole('heading',{name:'舊站與論壇巡查'}).waitFor();
  for(const a of await p.locator('.gap-list a[download]').evaluateAll(links=>links.map(l=>l.href))){
   if(a.startsWith('http'))assert.equal((await p.request.get(a)).status(),200,a);
  }
  console.log('PASS 舊帖替代座標可搜；轉移紋章、言靈、來源筆記由新版可查');
  await p.setViewportSize({width:390,height:844});
  await p.goto(url+'#type=gem');
  await results.filter({hasText:'AIR 魔石'}).click();
  assert.equal(await selection.locator('h2').innerText(),'AIR 魔石');
  assert.equal(await selection.getByRole('region',{name:'取得方法'}).isVisible(),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await p.evaluate(()=>document.querySelector('.stone-sheet').scrollIntoView({block:'start'}));
  await picture('magic-stones-mobile');
  await p.setViewportSize({width:320,height:780});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('PASS 手機選取後跳詳情；320／390px 無橫向溢出，瀏覽不載入外站');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
