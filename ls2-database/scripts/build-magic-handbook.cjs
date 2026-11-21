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
 '本圖鑑收錄 13 種魔石的外觀、用途、取得方法與價格。資料適用於原版《樂園》，未經現行版本逐項實測。',
 '',
 '店舖售價為購入價格，賣出價為玩家出售所得。裝備表列值不代表有商店出售；玩家價格若涉及技能條件，則另列說明。座標只適用於指定區域及樓層。',
 '',
 '[開啟新版魔石圖鑑](atlas-preview.html#type=gem&entry=life-gem) · [舊站與論壇巡查](LifeStorm2-舊站巡查.md)',
 '',
];
for(const r of db.records.filter(r=>r.stone)){
 out.push('## '+r.title,'','![精靈聯盟原圖：'+r.title+']('+media.entries[r.id].src+')','',r.summary,'','### 取得方法','');
 for(const m of r.stone.methods)out.push('- **'+m.label+'**：'+m.text);
 out.push('','### 舊價記錄','');
 for(const p of r.stone.prices)out.push('- '+p.label+'：**'+fmt.format(p.value)+' G**');
 if(r.stone.prices.some(p=>p.value===0))out.push('','0 G 為表列值，不代表可免費購買。');
 out.push('','<details><summary>備註：取得條件、價格與原圖來源</summary>','');
 if(r.stone.note)out.push(r.stone.note,'');
 out.push('- 原圖：'+refs(['stone-wing']));
 for(const m of r.stone.methods)out.push('- '+m.label+'：'+refs(m.refs));
 for(const p of r.stone.prices)out.push('- '+p.label+'：'+p.detail+' '+refs(p.refs));
 out.push('','</details>','');
}
for(const id of ['force-tablets','magic-stone-bounties','transfer-emblem','word-magic']){
 const r=db.records.find(r=>r.id===id);
 out.push('## '+r.title,'',r.summary,'');
 for(const [label,info] of r.facts)out.push('- **'+label+'**：'+info);
 if(r.steps?.length)out.push('',...r.steps.map((step,i)=>(i+1)+'. '+step));
 if(r.note)out.push('',r.note);
 out.push('','<details><summary>備註：資料來源</summary>','',refs(r.sources),'','</details>','');
}
const output=path.resolve(__dirname,'../LifeStorm2-魔石資料.md'), content=out.join('\n');
if(process.argv.includes('--check')){
 if(fs.readFileSync(output,'utf8')!==content)throw new Error('Magic-stone supplement is out of date.');
}else fs.writeFileSync(output,content,'utf8');
