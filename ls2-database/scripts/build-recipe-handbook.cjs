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
 '本機圖鑑資料。共 '+rc.count+' 招、'+Object.values(data.rows).reduce((a,n)=>a+n,0)+' 行來源觀察（沙威馬兩個鏡像同一份表，只計一次）。只整理合成欄位，不收錄舊攻略的說明正文。',
 '',
 '- 數量係合成欄使用嘅格數，唔等於每次施法消耗同數量魔石。',
 '- 逐格照原表左至右排列。'+link('recipe-controls')+'只記載正確排列會顯示招名，唔證明每個位置一定不可換。單格或全部同款無先後差別；舊操作說明提到選兩粒或以上，單石招的登錄方式仍待實測。',
 '- 雷神煙火同麻痺煙火在幾份舊表中用同一批魔石，但頭兩格次序相反，係舊表中可以直接核對嘅次序證據。',
 '- 魔石短碼由'+link('recipe-legend')+'核對。風之樂園、精靈聯盟、天魂憑相同法術圖號對齊，唔當成三次遊戲實測；幻殺、沙威馬以配方、MP 和法術名稱比對，少數有明確標明為疑似對應。',
 '- '+link('recipe-sauwima')+'同'+link('recipe-sauwima-tw')+'兩個頁面魔石配方一致，只當作一份資料。',
 '',
 '[開啟配方圖鑑](atlas-preview.html#type=recipe) · [13 粒魔石資料](LifeStorm2-魔石資料.md)',
 '',
];
for(const [group,groupName] of Object.entries(data.groups)){
 out.push('## '+groupName,'');
 for(const r of rc.records.filter(x=>x.recipe.group===group)){
  const p=r.recipe;
  out.push('### ['+r.title+']('+ref(r.id)+')','');
  if(p.note)out.push(p.note,'');
  out.push('次序：'+(p.order==='evidence'?'舊表同組成、不同次序；對照 ['+rc.records.find(x=>x.recipe.number===p.orderPair).title+']('+ref('recipe-'+p.orderPair)+')。':p.order==='identical'?'單格或全部同款，無先後差別。':'原表列出排列，未證實可否調換。'),'');
  for(const v of p.variants){
   out.push('- **'+v.gems.length+' 粒**（'+count(v.gems)+'）：'+v.gems.map((c,i)=>(i+1)+'. '+c).join(' → ')+'。');
   out.push('  - '+v.observations.map(o=>link(o.source)+(o.label===r.title?'':'「'+o.label+'」')+' · '+o.mp+' MP').join('；'));
  }
  out.push('');
 }
}
const output=path.resolve(__dirname,'../LifeStorm2-魔法合成配方.md'), content=out.join('\n');
if(process.argv.includes('--check')){
 if(fs.readFileSync(output,'utf8')!==content)throw new Error('Recipe supplement is out of date.');
}else fs.writeFileSync(output,content,'utf8');
