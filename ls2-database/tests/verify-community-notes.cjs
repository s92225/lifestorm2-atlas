'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(path.join(process.env.LS2_QA,'node_modules/playwright-core'));
const base=process.env.LS2_ATLAS_URL??'http://127.0.0.1:8766/ls2-database/atlas-preview.html';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const width of [390,1440]){
   const p=await browser.newPage({viewport:{width,height:960}}), errors=[];
   p.setDefaultTimeout(8000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'#/entry/quest-letter');
   await p.getByRole('heading',{name:'任務流程'}).waitFor();
   assert.match(await p.locator('.quest-steps').innerText(),/妮娜宅邸（東 662、南 1226）/);
   assert.equal(await p.locator('a[href$="/1575938454821404865"]').count(),1);
   await p.goto(base+'#/catalogue/magic-stones?entry=air-gem');
   const inspector=p.locator('#inspector'), methods=inspector.locator('.stone-methods');
   assert.match(await methods.innerText(),/玩家版入口[\s\S]*東 497、南 710[\s\S]*艾兒菲爾克[\s\S]*艾卡羅斯艾力歐斯[\s\S]*現售品項及價格未逐件核對[\s\S]*舊版店舖/);
   assert.match(await inspector.getByRole('link',{name:'查看舊版魔女之屋地面圖'}).getAttribute('href'),/598-451$/);
   const notes=inspector.locator('.stone-notes');
   await notes.locator('summary').click();
   for(const id of ['1576259104538759299','1576154766805962768','1572265430515580928']){
    assert.ok(await notes.locator('a[href$="/'+id+'"]').isVisible());
   }
   const airDrop=methods.locator('div').filter({has:p.getByText('網頁版掉落',{exact:true})});
   assert.match(await airDrop.innerText(),/1005 號地圖[\s\S]*迷宮蜘蛛[\s\S]*3%/);
   assert.match(await notes.innerText(),/12 次擊殺、2 次實際掉落/);
   await airDrop.getByRole('link',{name:'查看怪物條目'}).click();
   await inspector.getByRole('heading',{name:'迷宮蜘蛛',exact:true}).waitFor();
   assert.match(await inspector.innerText(),/3% 掉 1 顆/);
   for(const [id,name,expected] of [
    ['elect-gem','ELECT 魔石',/497、南 710[\s\S]*魔女之館購買[\s\S]*舊版怪物掉落[\s\S]*舊版通緝獎賞/],
    ['inteli-gem','INTELI 魔石',/紅色及綠色撒旦皆可掉落[\s\S]*現行版樓層及掉落率尚未確認/],
    ['metal-gem','METAL 魔石',/無限之間[\s\S]*浮遊之間[\s\S]*現行版的掉落怪物與機率未確認[\s\S]*舊版掉落位置/]
   ]){
    await p.goto(base+'#/catalogue/magic-stones?entry='+id);
    await inspector.getByRole('heading',{name,exact:true}).waitFor();
    assert.match(await methods.innerText(),expected);
   }
   await p.goto(base+'#/catalogue/equipment?family=bow&q='+encodeURIComponent('冰之弓')+'&entry=weapon-bow-ice-web');
   await inspector.getByRole('heading',{name:'冰之弓',exact:true}).waitFor();
   const acquisition=inspector.locator('.item-acquisition');
   assert.match(await acquisition.innerText(),/冰原巨人[\s\S]*網頁版玩家回報[\s\S]*掉落率未確認/);
   assert.doesNotMatch(await acquisition.innerText(),/舊表裝備階級/);
   await acquisition.getByRole('link',{name:/冰原巨人/}).click();
   await inspector.getByRole('heading',{name:'冰原巨人',exact:true}).waitFor();
   await inspector.locator('.loot-index').getByRole('link',{name:/冰之弓/}).click();
   await inspector.getByRole('heading',{name:'冰之弓',exact:true}).waitFor();
   await p.goto(base+'#/catalogue/magic-stones?entry=death-gem');
   assert.match(await methods.innerText(),/東 497、南 710/);
   assert.doesNotMatch(await methods.innerText(),/艾卡羅斯艾力歐斯/);
   await p.goto(base+'#/catalogue/equipment?q='+encodeURIComponent('精靈之靴'));
   await inspector.getByRole('heading',{name:'精靈之靴',exact:true}).waitFor();
   assert.match(await inspector.innerText(),/白之塔 14 樓龍騎士掉鞋[\s\S]*尚未核對掉落品名/);
   assert.match(await inspector.locator('.loot-index').innerText(),/龍騎士[\s\S]*火山/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS '+width+'px: new Ice Bow and crystal reports, existing source links, and unconfirmed drops remain separate.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
