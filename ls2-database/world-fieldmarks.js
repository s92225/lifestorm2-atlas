/* Places shown on the world map that are not ordinary atlas records. */
(() => {
 'use strict';
 const {routes,sources:mentorSources}=window.LS2MentorTransit,{stops,start}=window.LS2MentorGuide;
 const ice=window.LS2IceBlack,gateSource=ice.sources['game-grenia-1600'];
 const sources={...mentorSources,'game-grenia-1600':[gateSource.name,gateSource.url]};
 const {regions}=window.LS2MentorGeography,marks=[];
 const questUrl='#/entry/quest-explorer';
 const href=(region,layer,mark)=>'#/maps?'+new URLSearchParams({region,...(layer==='all'?{}:{layer}),...(mark?{mark}:{})});
 const startMark={...start,region:'grenia',layer:'quest',icon:'hourglass',name:'砂時鐘任務・拉蘭王宮',overview:true,tag:'任務起點 · '+start.coordinateLabel,refs:['dock','kimo','wing'],aliases:'沙鐘 沙時鐘 沙中 砂鐘 計時沙 二轉 接任務 十九人技',cta:'查看十九位導師與建議路線',url:questUrl};
 marks.push(startMark,{id:'black-gate',region:'grenia',layer:'transit',xy:ice.gate.xy,name:'黑門・葛莉尼亞',label:'黑門',
  icon:'pin',overview:true,tag:'現行觸發格 · 落點未核實',aliases:'黑之島 黑島 時空門 黑門 1600',
  note:ice.gate.status,refs:['game-grenia-1600'],cta:'查看黑之島資料',url:ice.islandHref});
 for(const [k,r] of Object.entries(routes)){
  r.nodes.forEach((n,i)=>{
   if(!n.xy)return;
   const warp=r.type.includes('傳送'),id='transit-'+k+'-'+i,region=regions[n.region].key;
   const labels={ruine:'魯伊涅傳送陣',maze:'大迷路・傳送上島',hut:i?'小屋・傳送到達':'森林傳送？',ferry:i?'初始之島渡船':'去初始之島',capital:i?n.label:'去索利爾'};
   marks.push({id,region,layer:'transit',xy:n.xy,approximate:n.kind==='approximate',label:labels[k]??n.label,name:n.label,icon:warp?'portal':r.type==='渡船'?'ship':'cave',
    overview:warp||(k==='ferry'&&i===1),tag:r.type+' · '+(n.kind==='disputed'?'座標用途未確認':n.kind==='approximate'?'碼頭約略位置':i===1&&r.dir==='→'?'目的地地標':k==='maze'?'解謎後・只標入口':'參考地標'),
    aliases:[r.name,r.aliases,r.type,n.label].filter(Boolean).join(' '),route:k,side:i,note:r.entry,refs:r.refs,cta:'查看二轉接駁說明',url:questUrl+'?view=terrain&connection='+k+'&side='+i});
  });
 }
 for(const [plate,r] of Object.entries(regions)){
  for(const [id,m] of Object.entries(r.marks)){
   const s=stops[id],shared=id==='thunder'?'transit-maze-0':id==='mage'?'transit-hut-'+(plate==='island'?1:0):null;
   marks.push({id:'mentor-'+id+'-'+plate,region:r.key,layer:'quest',xy:Array.isArray(m.loc)?m.loc:window.LS2WorldData.places[m.loc].xy,
    label:s.skill.replace('對炎系魔法增強','炎強').replace('對雷系魔法增強','雷強').replace('對冰系魔法增強','冰強')+(shared?(m.kind==='disputed'?'・傳送？':'・傳送'):''),name:s.skill+'・'+m.label,icon:shared?'portal':'flag',shared,
    overview:id==='monk',tag:'砂時鐘導師 · '+({disputed:'座標未確認',reference:'地標參考',place:'記錄位置'})[m.kind],
    note:m.note+' '+s.tip,refs:['dock','kimo','wind'],url:questUrl+'?view=terrain&station='+id+'&region='+plate,cta:'在二轉行程中查看此導師',
    aliases:['砂時鐘 沙時鐘 沙鐘 砂鐘 沙中 二轉 十九人技',m.label,s.place,s.skill,(window.LS2.records.find(x=>x.id==='quest-explorer')?.mentors??[]).find(row=>row[0]===s.skill)?.[1]??''].join(' ')});
  }
 }
 // Markers are buttons with screen-sized labels. Leaders terminate at the real
 // projected world tile; moving a label off a neighbour never moves its anchor.
 function paint(host,entries,project,width,height,selected,basePins,layer){
  const previous=host.contains(document.activeElement)?document.activeElement.dataset.field:null;
  const points=entries.map(m=>({m,p:project(m.xy)})).filter(({p:[x,y]})=>x>=0&&x<=width&&y>=0&&y<=height).sort((a,b)=>a.p[0]-b.p[0]);
  const lines=document.createElementNS('http://www.w3.org/2000/svg','svg'),ns=lines.namespaceURI,portals=document.createElementNS(ns,'g'),fragment=document.createDocumentFragment();
  lines.setAttribute('aria-hidden','true');fragment.append(lines);
  const traffic=layer==='transit',activeRoute=traffic&&marks.find(m=>m.id===selected)?.route;
  const muted=m=>activeRoute&&m.route!==activeRoute;
  // Connect landmarks on the same map, not label boxes or unverified arrival tiles.
  if(traffic){
   const keys=[...new Set(entries.map(m=>m.route).filter(key=>key&&Object.hasOwn(routes,key)))].sort((a,b)=>Number(a===activeRoute)-Number(b===activeRoute));
   for(const key of keys){
    const r=routes[key],a=r.nodes[0],b=r.nodes[1];
    if(a.region!==b.region||!a.xy||!b.xy||[a,b].some(n=>n.kind==='disputed'))continue;
    const [x1,y1]=project(a.xy),[x2,y2]=project(b.xy),group=document.createElementNS(ns,'g');
    group.setAttribute('class','wf-connection'+(activeRoute===key?' is-active':activeRoute?' is-muted':''));
    group.dataset.connection=key;
    for(const cls of ['connection-under','connection-link','connection-hit']){
     const line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1,y1,x2,y2,class:cls}))line.setAttribute(k,v);
     if(cls==='connection-hit')line.dataset.anchorField='transit-'+key+'-0';
     group.append(line);
    }
    lines.append(group);
   }
  }
  const badge=(p,left)=>{
   const b=document.createElement('button');b.type='button';b.className='wf-pin '+p.m.layer;b.dataset.field=p.m.id;
   b.setAttribute('aria-label',p.m.name+'，'+p.m.tag);b.setAttribute('aria-controls','place-inspector');b.setAttribute('aria-expanded',String(p.m.id===selected));
   const warp=p.m.icon==='portal';b.classList.toggle('is-warp',warp);b.classList.toggle('wf-muted',!!muted(p.m));
   b.innerHTML='<svg class="icon" aria-hidden="true"><use href="#i-'+(warp?'warp-pin':p.m.icon)+'"/></svg>';b.append(p.m.label);
   b.style.maxWidth=(width/2-10)+'px';b.style[left?'left':'right']='6px';p.button=b;fragment.append(b);
  };
  const lanes=[points.slice(0,Math.ceil(points.length/2)),points.slice(Math.ceil(points.length/2))];
  lanes.forEach((lane,j)=>lane.forEach(p=>badge(p,j===0)));host.replaceChildren(fragment);
  lanes.forEach((lane,j)=>{
   lane.sort((a,b)=>a.p[1]-b.p[1]);let last=0;
   const gap=Math.min(37,(height-8)/Math.max(lane.length,1));
   lane.forEach(({p:[x,y],m,button:b},i)=>{
    const w=b.offsetWidth,edge=j?width-w-6:w+6,min=Math.max(gap/2+3,last+(i?gap:0)),max=height-gap/2-3-(lane.length-i-1)*gap;
    const y0=Math.min(max,Math.max(min,y));
    const markY=[y0,...[20,40,60,80,100,120].flatMap(d=>[y0-d,y0+d])].find(v=>v>=min&&v<=max&&!basePins.some(t=>Math.abs(t.y-v)<34&&(j?t.x>edge-21:t.x<edge+21)))??y0;
    b.style.top=markY+'px';last=markY;
    const g=document.createElementNS(ns,'g');g.setAttribute('class',m.layer);
    const l=document.createElementNS(ns,'line');for(const [a,v] of Object.entries({x1:x,y1:y,x2:edge,y2:markY}))l.setAttribute(a,v);
    const c=document.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',m.id===selected?'5':'3.5');
    if(m.icon==='portal'){
     g.setAttribute('class','wf-warp-line');g.append(l);
     const pin=document.createElementNS(ns,'use');pin.setAttribute('href','#i-warp-pin');pin.setAttribute('class','warp-glyph');
     if(muted(m))pin.classList.add('wf-muted');for(const [k,v] of Object.entries({x:x-15,y:y-35,width:30,height:36,'data-anchor-field':m.id}))pin.setAttribute(k,v);portals.append(pin);
    }else{
     const hit=c.cloneNode();hit.setAttribute('r','9');hit.setAttribute('data-anchor-field',m.id);g.append(l,c,hit);
    }
    if(muted(m))g.classList.add('wf-muted');lines.append(g);
   });
  });
  lines.append(portals);
  if(previous)host.querySelector('[data-field="'+CSS.escape(previous)+'"]')?.focus({preventScroll:true});
 }
 window.LS2WorldFieldmarks={marks,href,sources,routes,paint};
})();
