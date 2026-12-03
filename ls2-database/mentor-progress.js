'use strict';
(() => {
 const legacyKey='ls2.explorer-itinerary.v1',key='ls2.explorer-clocks.v2';
 function parse(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}}
 function load(){
  const store=parse(key);
  if(Array.isArray(store?.clocks)&&store.clocks.length&&store.clocks.every(c=>Number.isSafeInteger(c?.id)&&c.id>0)){
   if(!store.clocks.some(c=>c.id===store.current))store.current=store.clocks[0].id;
   return store;
  }
  const old=parse(legacyKey);
  return {current:1,clocks:[{...(old&&typeof old==='object'?old:{}),id:1}]};
 }
 function write(store){try{localStorage.setItem(key,JSON.stringify(store));}catch{}}
 function add(store){
  const id=Math.max(...store.clocks.map(c=>c.id))+1;
  store.clocks.push({id,done:[]});
  return id;
 }
 const label=id=>'砂時鐘 '+id;
 window.LS2MentorProgress={load,write,add,label};
})();
