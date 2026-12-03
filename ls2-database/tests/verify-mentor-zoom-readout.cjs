'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const url=(process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html')+'#/entry/quest-explorer?view=terrain&goal=bow&station=mage&region=mainland';
const pause=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function contrast(loc){
 const styles=await loc.evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor]);
 const colors=styles.map(s=>s.match(/[\d.]+/g).map(Number));
 assert.ok(colors.every(c=>c[3]===undefined||c[3]===1),'non-transparent readout: '+styles);
 const lum=([r,g,b])=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
 const [hi,lo]=colors.map(lum).sort((a,b)=>b-a);
 assert.ok((hi+.05)/(lo+.05)>=7,'coordinate contrast: '+styles);
}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.LS2_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [1355,390]){
   const phone=width===390,p=await browser.newPage({viewport:{width,height:900},hasTouch:phone,isMobile:phone});
   await p.goto(url);const stage=p.locator('.mg-stage'),tools=p.locator('.mg-tools'),tip=stage.locator('.mg-coordinate');
   const click=loc=>phone?loc.tap():loc.click();
   await stage.scrollIntoViewIfNeeded();await p.locator('.mg-terrain').evaluate(i=>i.decode());await pause(p);
   if(phone){const r=await stage.boundingBox();await p.touchscreen.tap(r.x+r.width*.52,r.y+r.height*.5);}
   else await p.locator('[data-geo-pin=sight]').hover();
   await tip.waitFor();const match=/東 (\d+) · 南 (\d+)/;const first=(await tip.innerText()).match(match)[0];
   if(!phone)assert.equal(first,'東 359 · 南 1307');
   const plus=tools.locator('[data-geo-action=in]');await click(plus);await pause(p);
   assert.ok((await tools.innerText()).includes(first),'zoom button must keep the last inspected coordinates visible');
   const fixed=tools.locator('.mg-location-value');await contrast(fixed);
   for(let i=0;i<9&&!await plus.isDisabled();i++)await click(plus);
   assert.equal(await tools.locator('.mg-zoom').innerText(),'1000%');assert.ok((await tools.innerText()).includes(first));
   const r=await stage.boundingBox(),xy=[r.x+r.width*.49,r.y+r.height*.5];
   if(phone)await p.touchscreen.tap(...xy);else await p.mouse.move(...xy);
   await tip.waitFor();await pause(p);const next=(await tip.innerText()).match(match)[0];
   assert.ok((await fixed.innerText()).includes(next));await contrast(tip);
   for(const loc of [tip,fixed]){
    assert.ok(await loc.evaluate(el=>{
     const text=document.createRange();text.selectNodeContents(el);
     const r=text.getBoundingClientRect(),box=el.getBoundingClientRect();
     return r.left>=box.left-1&&r.right<=box.right+1&&r.left>=0&&r.right<=innerWidth+1;
    }),'all coordinate digits fit inside the visible badge');
   }
   if(process.env.LS2_ATLAS_QA)await stage.locator('..').screenshot({path:path.join(process.env.LS2_ATLAS_QA,'zoom-1000-'+width+'.png')});
   await click(tools.locator('[data-geo-action=out]'));await pause(p);assert.ok((await fixed.innerText()).includes(next));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.close();
  }
  console.log('PASS: desktop and touch retain last tile on button zoom to 1000%, update at max zoom, opaque high-contrast tooltip and stationary readout.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
