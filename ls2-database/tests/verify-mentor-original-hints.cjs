'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL||'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const entry=base+'#/entry/quest-explorer';
const expected={
 fire:['1264','316','夜間變成龍','1256','293'],heal:['1276','328','拉克尤恩','1284','334'],
 wand:['1045','572','1142','566','虛構之門'],merchant:['831','533','755','538'],
 identify:['684','407','686','416'],axe:['1271','910','1250','883'],
 mage:['440','577','129','55','隱形傳送點','魂魄','夜間現身','確切入口未確認'],
 bow:['1045','1284','夜間休息'],thunder:['825','1105','夜間休息','室內站位','菲爾那村下方的塔'],
 chest:['531','1007','530','夜間休息','555','1017'],ice:['169','836','75','南 4','地下三樓'],
 flame:['658','1255','租屋拍賣場'],dodge:['344','895','386','875'],cleric:['790','1278','大聖堂'],
 ferry:['拉蘭港','赫普蘭葛村','500 G'],spear:['奇特米村','198','830','125','1036','夜間休息','114','1021'],
 sight:['359','1307'],sword:['186','166','149','115','B3 酒館','劍王之王'],monk:['133','311','嚴爪','夜間休息']
};
function contains(text,phrases){
 for(const phrase of phrases)assert.ok(text.includes(phrase),phrase+' missing in: '+text);
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390}),errors=[];
   const hit=locator=>width===390?locator.tap():locator.click();
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(entry+'?goal=sword&station=bow');
   assert.equal(await page.locator('.mentor-original-hints').count(),0);
   const find=page.locator('.mentor-find');
   const seen=new Set();
   for(const region of ['mainland','island']){
    await hit(page.locator('[data-geo-region='+region+']'));
    const visible=page.locator('.mg-pin:visible');
    await visible.first().waitFor();
    const ids=await visible.evaluateAll(nodes=>nodes.map(n=>n.dataset.geoPin));
    for(const id of ids){
     await hit(page.locator('[data-geo-pin='+id+']'));
     assert.equal(await page.locator('#mentor-jump').inputValue(),id);
     assert.ok(await find.isVisible());
     assert.equal(await find.locator('details').count(),0);
     contains(await find.innerText(),expected[id]);
     seen.add(id);
    }
   }
   assert.deepEqual([...seen].sort(),Object.keys(expected).sort());
   if(process.env.LS2_ATLAS_QA){
    await hit(page.locator('[data-geo-pin=sword]'));
    await page.locator('.mentor-find').screenshot({path:path.join(process.env.LS2_ATLAS_QA,'inline-mentor-'+width+'.png')});
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.goto(entry+'?goal=bow&connection=maze');
   const reader=page.locator('.mg-transit-reader');await reader.waitFor();
   contains(await reader.innerText(),['菲爾那村下方的塔','抵達位置未確認，不設標記']);
   assert.equal(await reader.locator('[data-link-side="1"]').count(),0);
   await page.goto(entry+'?goal=bow&station=cleric');
   await hit(page.locator('[data-geo-extra=quest-start]'));
   contains(await reader.innerText(),['深宮怨男','計時沙','782','1233','王宮地標（約）']);
   await page.goto(entry+'?goal=bow&station=bow&view=original');
   const original=page.locator('.mentor-original');
   assert.match(await original.getAttribute('href'),/2up2\.jpg$/);
   contains(await page.locator('.mentor-plate-note').innerText(),['互通','未確認']);
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS inline hints '+width+'px: all 19 map stations, quest start, transfer and source map.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
