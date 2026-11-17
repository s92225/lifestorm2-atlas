'use strict';
const fs=require('node:fs'),path=require('node:path');
global.window=global;
for(const name of ['data','catalogues','enrich','media','magic-stones','archive-findings'])require('../'+name+'.js');
const {LS2:db,LS2Media:media}=global;
const fmt=new Intl.NumberFormat('en-US');
const refs=ids=>ids.map(id=>{const s=db.sources[id];return '['+s.name+']('+s.url+')';}).join('、');
const out=[
 '# LifeStorm 2｜魔石資料',
 '',
 '新版圖鑑補充資料。只整理可追溯的舊版來源，不代表現行伺服器實測。精靈聯盟裝備表的 13 粒均保留原名及對應原圖；沒有將沒有名稱的占位格補作新石。',
 '',
 '店舖售價、賣出價、玩家記錄與裝備表列值不是同一個概念。沒有買入列的魔石，不用裝備表列值推斷可購買。座標只適用於指定區域、樓層及來源。',
 '',
 '[開啟新版魔石圖鑑](atlas-preview.html#type=gem&entry=life-gem) · [舊站與論壇巡查](LifeStorm2-舊站巡查.md)',
 '',
];
for(const r of db.records.filter(r=>r.stone)){
 out.push('## '+r.title,'','![精靈聯盟原圖：'+r.title+']('+media.entries[r.id].src+')','',r.summary,'','### 取得方法','');
 for(const m of r.stone.methods)out.push('- **'+m.label+'**：'+m.text+'　'+refs(m.refs));
 out.push('','### 舊價記錄','');
 for(const p of r.stone.prices)out.push('- **'+p.label+' · '+fmt.format(p.value)+' G**：'+p.detail+'　'+refs(p.refs));
 out.push('');
}
for(const id of ['force-tablets','magic-stone-bounties','transfer-emblem','word-magic']){
 const r=db.records.find(r=>r.id===id);
 out.push('## '+r.title,'',r.summary,'');
 for(const [label,info] of r.facts)out.push('- **'+label+'**：'+info);
 if(r.steps?.length)out.push('',...r.steps.map((step,i)=>(i+1)+'. '+step));
 if(r.note)out.push('',r.note);
 out.push('','來源：'+refs(r.sources),'');
}
const output=path.resolve(__dirname,'../LifeStorm2-魔石資料.md'), content=out.join('\n');
if(process.argv.includes('--check')){
 if(fs.readFileSync(output,'utf8')!==content)throw new Error('Magic-stone supplement is out of date.');
}else fs.writeFileSync(output,content,'utf8');
