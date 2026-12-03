'use strict';
(() => {
 const groups={
  family:[['','全部','grid'],['sword','劍','sword'],['bow','弓','bow'],['spear','槍','spear'],['axe','斧','axe'],['staff','杖','wand'],['claw','爪','claw'],['body','鎧服','book'],['shield','盾','book'],['helm','頭盔','book'],['boots','靴','book'],['accessory','裝飾品','gem'],['ring','戒指','gem'],['quest','任務道具','flag']],
  tier:[['','全部色階'],['white','白色'],['yellow','黃色'],['purple','紫色'],['blue','藍色'],['unclassified','不適用']],
  price:[['','全部價格記錄'],['listed','有金額'],['not-for-sale','原表非賣品'],['unrecorded','未列金額']],
  resistance:window.LS2Resistance.options,
  sort:[['','圖鑑順序'],['attack-desc','攻擊：高至低'],['price-asc','原表價格：低至高'],['name','名稱排序']]
 };
 const keys=Object.keys(groups);
 function read(params){
  return Object.fromEntries(keys.map(key=>{
   const value=params.get(key);
   return [key,groups[key].some(([k])=>k===value)?value:''];
  }));
 }
 function fields(r){
  const eq=r.equipment, family=groups.family.find(([key,label])=>key&&eq?.family===label)?.[0]??(r.tag==='任務道具'?'quest':'');
  const tier=groups.tier.find(([key,label])=>key&&eq?.tier===label)?.[0]??'unclassified';
  const p=String(eq?.price??'').normalize('NFKC').replace(/[,\s]/g,'');
  const amount=/^\d+G$/i.test(p)?Number(p.slice(0,-1)):null;
  const price=/^非[賣売]品$/u.test(p)?'not-for-sale':amount!==null?'listed':'unrecorded';
  const stat=String(eq?.stats??'').normalize('NFKC').match(/\bATK\s*([+-]?\s*\d+)/i);
  return {family,tier,price,amount,attack:stat?Number(stat[1].replace(/\s/g,'')):null};
 }
 function allows(r,filter){
  const f=fields(r);
  return ['family','tier','price'].every(key=>!filter[key]||filter[key]===f[key])&&window.LS2Resistance.matches(r,filter.resistance);
 }
 const names=new Intl.Collator('zh-HK',{numeric:true});
 function order(list,sort){
  if(sort==='attack-desc')return list.toSorted((a,b)=>(fields(b).attack??-Infinity)-(fields(a).attack??-Infinity));
  if(sort==='price-asc')return list.toSorted((a,b)=>(fields(a).amount??Infinity)-(fields(b).amount??Infinity));
  if(sort==='name')return list.toSorted((a,b)=>names.compare(a.title,b.title));
  return list;
 }
 window.LS2EquipmentFilters={groups,keys,read,fields,allows,order};
})();
