'use strict';
const fs=require('node:fs'),path=require('node:path');
global.window=global;
for(const name of ['data','catalogues','enrich','media','magic-stones','magic-recipe-data','magic-recipes'])require('../'+name+'.js');
const {LS2Recipes:rc, LS2:db, LS2RecipeData:data}=global;
const link=(id,label)=>'['+(label??db.sources[id].name)+']('+db.sources[id].url+')';
const ref=id=>'atlas-preview.html#type=recipe&entry='+id;
const count=seq=>{
 const n=new Map();
 for(const gem of seq)n.set(gem,(n.get(gem)??0)+1);
 return [...n].map(([code,num])=>code+' × '+num).join('、');
};
const out=[
 '# LifeStorm 2｜魔法合成配方',
 '',
 '本圖鑑收錄 '+rc.count+' 項原版魔法配方。數量指合成欄內所需的魔石，並非每次施法的消耗量。',
 '',
 '由左至右放入魔石。部分法術使用相同的一組魔石，但次序不同，例如「雷神煙火」與「麻痺煙火」。單格配方沒有先後之分，登錄方法未確認。',
 '',
 '<details><summary>備註：核對方法與適用範圍</summary>','',
 '共核對 '+Object.values(data.rows).reduce((a,n)=>a+n,0)+' 筆記錄。'+link('recipe-controls')+'指出排列正確後會顯示法術名稱，未逐項驗證所有排列。魔石短碼根據'+link('recipe-legend')+'核對。',
 '',
 '風之樂園、精靈聯盟及天魂的記錄按法術圖號配對，並非三次獨立實測。幻殺及沙威馬的記錄則按配方、MP 及法術名稱比對；有疑問的對應另作標示。'+link('recipe-sauwima')+'與'+link('recipe-sauwima-tw')+'的配方相同，僅計一次。','','</details>',
 '',
 '[開啟配方圖鑑](atlas-preview.html#type=recipe) · [13 粒魔石資料](LifeStorm2-魔石資料.md)',
 '',
];
for(const [group,groupName] of Object.entries(data.groups)){
 out.push('## '+groupName,'');
 for(const r of rc.records.filter(x=>x.recipe.group===group)){
  const p=r.recipe;
  out.push('### ['+r.title+']('+ref(r.id)+')','');
  const conflict=p.variants.length>1;
  if(conflict)out.push(r.summary,'');
  else {const gems=p.variants[0].gems;out.push('**'+gems.length+' 顆**（'+count(gems)+'）：'+gems.join(' → ')+'。','');}
  out.push('魔法消耗：'+p.mps.join(' 或 ')+' MP'+(p.mps.length>1?'（確切數值未確認）。':'。'),'');
  out.push('次序：'+(p.order==='evidence'?'前兩格對調後可組成 ['+rc.records.find(x=>x.recipe.number===p.orderPair).title+']('+ref('recipe-'+p.orderPair)+')。':p.order==='identical'?'只有一格或全部使用同款魔石，無須區分先後。':'請按所列次序放入；能否調換位置未確認。'),'');
  out.push('<details><summary>備註：配方與來源</summary>','');
  if(p.note)out.push(p.note,'');
  for(const v of p.variants){
   if(conflict)out.push('- **'+v.gems.length+' 顆**（'+count(v.gems)+'）：'+v.gems.join(' → ')+'。');
   out.push((conflict?'  - ':'- ')+v.observations.map(o=>link(o.source)+(o.label===r.title?'':'「'+o.label+'」')+' · '+o.mp+' MP').join('；'));
  }
  out.push('','</details>','');
 }
}
const output=path.resolve(__dirname,'../LifeStorm2-魔法合成配方.md'), content=out.join('\n');
if(process.argv.includes('--check')){
 if(fs.readFileSync(output,'utf8')!==content)throw new Error('Recipe supplement is out of date.');
}else fs.writeFileSync(output,content,'utf8');
