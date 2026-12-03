'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
const expected={
 blaze:/創角取得[\s\S]*魔法師[\s\S]*拉蘭城魔法店 1/,
 life:/創角取得[\s\S]*僧侶[\s\S]*索尼爾城魔法店/,
 air:/地下迷宮 B3[\s\S]*迷宮蜘蛛[\s\S]*通緝獎賞/,
 ice:/地下迷宮 B3 的冰宮[\s\S]*隱形敵人[\s\S]*通緝獎賞/,
 evil:/魔女之屋[\s\S]*通緝獎賞[\s\S]*掉落未確認/,
 elect:/魔女之屋[\s\S]*阿魯達那王之墓[\s\S]*殭屍王/,
 light:/魔女之屋[\s\S]*密林遺跡 5F[\s\S]*入口座標未確認/,
 death:/魔女之屋[\s\S]*購買條件[\s\S]*所需星數未確認/,
 inteli:/古代遺跡最底層（B10）[\s\S]*撒旦[\s\S]*通緝獎賞/,
 metal:/浮遊之間[\s\S]*祈禱巨人[\s\S]*通緝獎賞/,
 holy:/冰之碉堡 B4（東 68、南 70）[\s\S]*冰靈多恩/,
 space:/白之塔 15F[\s\S]*魯法斯/,
 force:/隆特尼亞[\s\S]*光、闇、龍、鷲[\s\S]*領取步驟未確認/
};
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:980}}),errors=[];
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   const overview='#/catalogue/magic-stones', entry=(id)=>base+overview+'?entry='+id+'-gem';
   const rows=page.locator('.gem-finder a[data-entry]'), scope=page.locator('#inspector'), heading=scope.locator('h2');
   const pick=async id=>{
    await rows.filter({has:page.getByText(id.toUpperCase()+' 魔石',{exact:true})}).click();
    await heading.filter({hasText:id.toUpperCase()+' 魔石'}).waitFor();
   };
   await page.goto(base+overview);
   await page.getByRole('heading',{name:'魔石取得一覽'}).waitFor();
   assert.equal(await rows.count(),13);
   assert.ok(await scope.isHidden());
   for(const [id,pattern] of Object.entries(expected)){
    assert.match(await rows.and(page.locator('[data-entry="'+id+'-gem"]')).innerText(),pattern,id);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(process.env.LS2_ATLAS_QA)await page.screenshot({path:path.join(process.env.LS2_ATLAS_QA,'gem-sources-'+width+'.png')});
   await pick('space');
   await scope.getByRole('link',{name:'查看怪物',exact:true}).click();
   await heading.filter({hasText:'魯法斯'}).waitFor();
   await scope.locator('.loot-index').getByRole('link',{name:/SPACE 魔石/}).click();
   await heading.filter({hasText:'SPACE 魔石'}).waitFor();
   await page.goto(entry('air'));
   assert.equal(await scope.getByRole('link',{name:'查看地下迷宮 B3 地圖'}).getAttribute('href'),'#/maps/b3');
   await scope.getByRole('link',{name:'查看領賞地點'}).click();
   await heading.filter({hasText:'通緝犯魔石獎賞'}).waitFor();
   assert.match(await scope.innerText(),/索尼爾[\s\S]*拉蘭/);
   await page.goto(entry('elect'));
   await scope.getByRole('link',{name:'查看阿魯達那王之墓入口地面圖'}).click();
   await page.waitForURL(/#\/maps\/place-wind-grenia-93-961$/);
   await page.getByRole('heading',{name:/阿魯達那王的陵墓/}).first().waitFor();
   await page.goto(entry('force'));
   await scope.getByRole('link',{name:'查看四塊石版'}).click();
   await heading.filter({hasText:'召喚卡的四塊石版'}).waitFor();
   await page.goto(base+overview);
   const field=page.locator('#finder-input');
   await field.fill('浮遊之間');
   await heading.filter({hasText:'METAL 魔石'}).waitFor();
   assert.equal(await rows.count(),1);
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: 13 locations, search, monster backlinks, bounty, map and tablets.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
