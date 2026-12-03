'use strict';
(() => {
 const db=window.LS2,batch=window.LS2Catalogues,notesByTable=window.LS2WindWeaponNotes;
 const byId=new Map(db.records.map(r=>[r.id,r]));
 const include=(list,value)=>{if(!list.includes(value))list.push(value);};
 const isUnknown=method=>method.kind.startsWith('入手未');
 function buildMethod(r,source,[kind,text,id,drop]){
  if(!drop)return {kind,text,link:byId.has(id)?'#/entry/'+id:null};
  let m=byId.get(id);
  if(!m){
   m={id,title:drop.monster,kind:'monster',region:'general',tag:'怪物掉寶',area:drop.place,status:'archive',depth:'curated',
    sources:[],related:[],facts:[['地點',drop.place]],summary:drop.place+'。舊版掉落記錄；掉落率未確認。'};
   db.records.push(m);byId.set(id,m);
  }
  if(m.kind!=='monster')throw Error('Invalid weapon drop: '+id);
  include(r.droppedBy??=[],id);include(m.loot??=[],r.id);include(r.related,id);include(m.related,r.id);include(m.sources,source);
  return {kind,text,link:'#/catalogue/monsters?entry='+id};
 }
 // These comparisons are per item: two different names are not automatically the same enemy.
 const dropDiscrepancies=new Set(['護手利刃','菊一文字','斷罪劍']);
 const moreSpecificDrop=new Set(['鏡之劍','鐵針線せん','亂舞櫻']);
 const exchangeDiscrepancy='舊表記為「ジョパン・ヘラケレス」，另一表記為「裘邦・黑爾蓋斯」；是否同一通緝犯未確認。';
 function mergeMethods(old,addition,name){
  if(!old)return addition;
  const known=addition.filter(m=>!isUnknown(m));
  if(!known.length&&old.methods.some(m=>!isUnknown(m)))return old.methods;
  if(!known.length)return addition;
  return [
   ...old.methods.filter(m=>!isUnknown(m)&&!known.some(n=>n.kind===m.kind)),
   ...known.flatMap(n=>{
    if(n.kind==='怪物掉落'){
     const same=old.methods.find(m=>m.kind===n.kind&&m.link===n.link);
     const different=old.methods.filter(m=>m.kind===n.kind&&m.link!==n.link);
     return [moreSpecificDrop.has(name)||!same?n:same,...different];
    }
    if(['購買','初始裝備','寶箱','賞金交換'].includes(n.kind)){
     const existing=old.methods.find(m=>m.kind===n.kind);
     if(existing)return [existing];
    }
    return [n];
   })
  ];
 }
 for(const key of ['staff','bow','claw','axe','spear','sword']){
  const source='weapon-'+key, table=key==='staff'?notesByTable.staffById:notesByTable[key];
  const weapons=db.records.filter(r=>r.equipment?.source===source);
  const missing=new Set(Object.keys(table));
  for(const r of weapons){
   const eq=r.equipment, name=eq.title;
   const tableKey=key==='staff'?eq.id.slice(source.length+1):name;
   if(!missing.delete(tableKey))throw Error('Missing or duplicate weapon note: '+eq.id+' ('+name+')');
   const [rawMethods,notes=[]]=table[tableKey], old=r.acquisition;
   const methods=mergeMethods(old,rawMethods.map(m=>buildMethod(r,source,m)),name);
   const rank=eq.tierOriginal.replace(/\s*[（(].*$/u,'').replace(/\s*裝備$/u,'').trim();
   const sourceNotes=[];
   if(name==='ファブニール')sourceNotes.push(exchangeDiscrepancy);
   if(name==='魔劍迪法恩蘇')sourceNotes.push('風之樂園未記載入手方式；尼斯島的掉落目前只有《神兵利器》的記錄。');
   if(name==='村正')sourceNotes.push('賞金對象一表記作「吉維」，另一表記作「極威・利奇」；是否同一對象未確認。');
   if(name==='ファブニール'||name==='村正'){
    const exchange=methods.findIndex(m=>m.kind==='賞金交換');
    if(exchange>=0)methods[exchange]={...methods[exchange],text:'可以通緝犯魂魄換取；賞金對象在舊表的名稱不一致，尚未確認。'};
   }
   if(name==='鏡之劍')sourceNotes.push('第 8 樓只見於風之樂園；另一表只記黑之神殿，未標樓層。');
   const notice=dropDiscrepancies.has(name)?'舊表所列怪物名稱有出入，目前無法確認是否為同一怪物。':old?.notice;
   r.acquisition={...old,title:old?.title??r.title,rank:old?.rank??rank,methods,notes,source,notice,sourceNotes};
   if(old?.onlySword&&notes.some(([label])=>label==='裝備限制'))r.acquisition.onlySword=false;
   if(r.depth==='basic'&&(methods.some(m=>!isUnknown(m))||notes.length))r.depth='curated';
   if(!r.summary||r.summary.includes('基本欄位'))r.summary=methods.map(m=>m.kind+'：'+m.text).join(' ');
  }
  if(missing.size)throw Error('Weapon notes without records: '+[...missing].join(', '));
  const fields='名稱、舊記價格、能力、原表色階、備註（取得方式、限制、效果、抗性及稱號）';
  const gap='備註已逐項整理；未記載、版本差異及未確認項目已標註。';
  for(const report of [...batch.reports,...db.coverage].filter(p=>p.id===source))Object.assign(report,{fields,gap});
  if(db.sources[source])db.sources[source].note=fields;
 }
})();
