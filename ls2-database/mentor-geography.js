'use strict';
(() => {
 const {stops,start}=window.LS2MentorGuide;
 // Coordinates belong to the named map/landmark only. Never project an indoor or ship tile on land.
 const mark=(label,loc,kind='place',note='舊版位置，未經現行版本實測。')=>({label,loc,kind,note});
 const regions={
  mainland:{key:'grenia',title:'葛利尼亞大陸',marks:{
   cleric:mark('大聖堂',[790,1278],'reference','標示王都大聖堂；並非教堂內的站立位置。'),
   flame:mark('租屋拍賣場',[658,1255],'reference','標示拉蘭拍賣場；並非人物在房內的站立位置。'),
   sight:mark('王都西面',[359,1307]),chest:mark('威斯塔村','vester','reference','兩份舊表的人物位置差一格；此點只標村落。'),
   dodge:mark('賽斯城',[344,895]),spear:mark('海賊村外',[125,1036]),bow:mark('釣魚人之屋',[1045,1284]),axe:mark('安迪貝密林',[1271,910]),
   thunder:mark('大迷路入口','wind-grenia-825-1105','reference','只標地面入口。迷宮內導師座標有三個讀數，沒有畫入內路線。'),
   merchant:mark('索尼爾城',[831,533]),identify:mark('識別導師',[684,407],'place','地名有不同寫法，位置相同。'),
   mage:mark('傳送位置記錄',[440,577],'disputed','此座標與魔女之森及小屋回程有關，入口位置未確認。'),
   ice:mark('斯溫蒂洞口',[169,836],'disputed','此處標示洞口，南座標未確認。導師位於洞內。'),
   heal:mark('南滅哈布',[1276,328]),fire:mark('北滅哈布',[1264,316]),
   wand:mark('艾卡神殿',[1045,572],'reference','舊表的神殿位置。抵達神殿後，前往長老右側的房間。'),
   ferry:mark('拉蘭港','laran-pier','reference','標記僅代表登船港口。福特希摩在往返初始島的船上，沒有固定陸地位置。')
  }},
  island:{key:'londinia',title:'隆特尼亞・初始島',marks:{
   monk:mark('魯波依村','rupoi','reference','只標村落。嚴爪只在日間現身；三份舊表的站立位置不一樣。'),
   sword:mark('迷宮入口','dojo','reference','地面箭頭只指入口，劍術導師在地下都市 B3 酒館，不在地面。'),
   mage:mark('魔法師小屋',[129,55],'reference','小屋要由大陸魔女之森傳送過去，無法從初始島直接步行抵達。'),
   ferry:mark('初始島碼頭','port','reference','只標碼頭。船上導師即大陸圖標示的福特希摩。')
  }}
 };
 const kindName={place:'位置舊記',reference:'地標參考',disputed:'讀數有差異'};
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const number=n=>String(n).padStart(2,'0');
 const checkMark='<svg class="mg-visit-mark" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 6 2.6 2.6L10 3.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 function mount(panel,reader,onVisit){
  const $=s=>panel.querySelector(s);
  const {routes,sources,byStop}=window.LS2MentorTransit;
  panel.innerHTML=`<div class="mg-bar"><div class="mentor-tabs" role="group" aria-label="地圖地區">${Object.entries(regions).map(([k,r])=>`<button type="button" data-geo-region="${k}">${r.title}</button>`).join('')}</div><button type="button" class="mg-switch" data-transport aria-pressed="false">⇄ 傳送與交通</button></div>
   <div class="mg-stage" tabindex="0" role="region" aria-label="互動地形圖；移動游標或輕點讀取東、南座標。方向鍵平移，加減號縮放，0 返回全圖">
    <img class="mg-terrain" draggable="false" alt=""><svg class="mg-leaders" aria-hidden="true"></svg><div class="mg-pins"></div><span class="mg-coordinate" hidden></span><span class="mg-image-error" hidden>底圖未能載入，仍可選取站號。</span></div>
   <div class="mentor-maptools mg-tools"><div class="mg-location" role="group" aria-label="地圖座標"><small class="mg-location-source">地圖座標</small><output aria-live="off" class="mg-location-value">—</output></div><span class="mg-legend">● 舊版位置　○ 地標　◇ 有差異</span><span class="mg-visited-key">${checkMark}已拜訪</span><div role="group" aria-label="地形圖縮放"><button type="button" data-geo-action="out" aria-label="縮細地形圖">−</button><output class="mg-zoom"></output><button type="button" data-geo-action="in" aria-label="放大地形圖">＋</button><button type="button" data-geo-action="fit">全圖</button></div></div>`;
  const stage=$('.mg-stage'),img=$('.mg-terrain'),leaders=$('.mg-leaders'),pinLayer=$('.mg-pins');
  const surface=window.LS2World,data=window.LS2WorldData;
  const readout=$('.mg-coordinate'),imageError=$('.mg-image-error');
  const coordSource=$('.mg-location-source'),coordValue=$('.mg-location-value');
  let probe=null,probeFrame=0,tap=null,lastReading=null;
  function fixed(label,value){
   if(coordSource.textContent!==label)coordSource.textContent=label;
   if(coordValue.textContent!==value)coordValue.textContent=value;
  }
  const formatTile=xy=>'東 '+xy[0]+' · 南 '+xy[1];
  function idleReading(){
   readout.hidden=true;
   if(lastReading){fixed('上次'+lastReading.label,lastReading.value);return;}
   const xy=current&&w>0&&h>0&&surface.tileAt(meta,[(w/2-ox)/(base*z),(h/2-oy)/(base*z)]);
   fixed('地圖中心（約）',xy?formatTile(xy):'範圍外');
  }
  function clearProbe(reset=false){probe=null;if(reset)lastReading=null;showProbe();}
  function showProbe(){
   if(!current||!img.complete||!img.naturalWidth||!w){readout.hidden=true;fixed('地圖座標','—');return;}
   if(!probe){idleReading();return;}
   const bounds=stage.getBoundingClientRect(),x=probe[0]-bounds.left-stage.clientLeft,y=probe[1]-bounds.top-stage.clientTop;
   const at=document.elementFromPoint(...probe);
   if(!at||!stage.contains(at)||x<0||y<0||x>=w||y>=h){idleReading();return;}
   // Text tags can be far from their anchors. Over a tag, show its landmark, not the ground behind the label.
   const targetData=at.closest('[data-geo-pin],[data-geo-extra],[data-link-pin],[data-geo-target],[data-geo-warp]')?.dataset;
   const id=targetData&&(targetData.geoPin||targetData.geoExtra||targetData.linkPin||targetData.geoTarget),item=targetData&&items.find(it=>id?it.id===id:it.warp===targetData.geoWarp);
   const xy=surface.tileAt(meta,item?item.p:[(x-ox)/(base*z),(y-oy)/(base*z)]);
   if(!xy){readout.hidden=true;fixed('游標位置','範圍外');return;}
   const approx=!item||['disputed','approximate'].includes(item.m.kind);
   const value=formatTile(xy),label=(item?'地標':'位置')+(approx?'（約）':'');
   lastReading={label,value};fixed((item?'':'指向')+label,value);
   const text=(item?'地標　':'')+value+(approx?'（約）':'');
   if(readout.textContent!==text)readout.textContent=text;
   readout.hidden=false;
   const rw=readout.offsetWidth,rh=readout.offsetHeight;
   readout.style.left=clamp(x+14+rw<=w?x+14:x-rw-14,3,w-rw-3)+'px';
   readout.style.top=clamp(y>rh+14?y-rh-10:y+14,3,h-rh-3)+'px';
  }
  function probeAt(e){probe=[e.clientX,e.clientY];if(!probeFrame)probeFrame=requestAnimationFrame(()=>{probeFrame=0;showProbe();});}
  img.addEventListener('load',()=>{imageError.hidden=true;showProbe();});
  img.addEventListener('error',()=>{clearProbe(true);imageError.hidden=false;});
  let current=null,reg,meta,items=[],state=null,z=1,pan=[0,0],base=1,ox=0,oy=0,w=0,h=0;
  const contacts=new Map();let gesture=null,raf=0,transit=false,link='ruine',side=0,mentorRegion='mainland';
  reader.innerHTML=`<label>傳送與交通<select aria-label="選擇交通接駁">${Object.entries(routes).map(([id,r])=>`<option value="${id}">${r.name}</option>`).join('')}</select></label><div class="mg-link-detail" aria-live="polite"></div><button type="button" class="mg-back">返回導師位置</button>`;
  function readLink(){
   const r=routes[link];reader.querySelector('select').value=link;
   let trip='';
   if(link==='maze'){
    const next=state.order[state.order.indexOf('thunder')+1];
    trip=state.featherActions?.some(a=>a.from==='island')?'本路線以魔法之羽從初始島返回大陸，須先搭去程渡船拜訪福特希摩，不要以大迷路傳送代替去程。':state.goal==='thunder'?'麗雷是第 19 站，此傳送不能縮短首十八站的行程。':['monk','sword'].includes(state.goal)?'這段行程須在去程渡船上拜訪福特希摩，不能以傳送代替去程。':['monk','sword'].includes(next)?'完成大迷路後便前往初始島，可使用單向傳送上島，回程乘船時再拜訪船員。':'這條路線並非直接從大迷路前往初始島，不建議為傳送而折返回迷宮。';
   }else if(link==='ferry'){
    trip=state.goal==='ferry'?'福特希摩是第 19 站。去程不要交談，留待回程上船後再拜訪。':['monk','sword'].includes(state.goal)?'去程上船就見福特希摩，下船後再拜訪島上的最後一位導師。':'本次安排回程船見福特希摩。';
   }
   reader.querySelector('.mg-link-detail').innerHTML=`<h3>${r.name}</h3><p class="mg-method">${r.type} · ${r.dir==='↔'?'雙向通行':'僅確認所示方向'}</p>
    <ol>${r.nodes.map((p,i)=>`<li><small>${i?'目的地':'出發地'}</small>${p.xy?`<button type="button" data-link-side="${i}" aria-pressed="${i===side}">${p.label}</button><span>${p.kind==='approximate'?'碼頭約略位置':`東 ${p.xy[0]}　南 ${p.xy[1]}${p.kind==='disputed'?' · 有差異':''}`}</span>`:`<b>${p.label}</b><span>抵達位置未確認，不設標記</span>`}</li>`).join('')}</ol>
    ${trip?`<p><b>本次行程：</b>${trip}</p>`:''}<p>${r.entry}</p><details class="mg-link-refs"><summary>備註：交通資料來源</summary>${r.note?`<p>${r.note}</p>`: ''}${r.refs.map(s=>`<a target="_blank" rel="noopener noreferrer" href="${sources[s][1]}">${sources[s][0]}</a>`).join(' · ')}</details>`;
  }
  function openLink(id,i=0){
   const key=routes[id].nodes[i].region,rebuild=!transit||key!==current;
   reader.querySelector('label').hidden=false;
   transit=true;link=id;side=i;reader.hidden=false;panel.dataset.layer='transit';$('[data-transport]').setAttribute('aria-pressed','true');
   if(rebuild)selectRegion(key);else refreshLabels();readLink();reader.scrollTop=0;render();focusActive();
  }
  function closeTransit(){
   if(reader.hidden)return;transit=false;reader.hidden=true;delete panel.dataset.layer;$('[data-transport]').setAttribute('aria-pressed','false');selectRegion(mentorRegion);render();
  }
  function showStart(){
   reader.hidden=false;reader.querySelector('label').hidden=true;panel.dataset.layer='start';
   reader.querySelector('.mg-link-detail').innerHTML=`<h3>砂時鐘任務起點</h3><p class="mg-method">${start.place}</p><p>東 ${start.xy[0]}　南 ${start.xy[1]} · ${start.coordinateLabel}</p><p>${start.note}</p><p>領取砂時鐘不計入拜訪次數，第一站視所選技能的路線而定。</p><details class="mg-link-refs"><summary>備註：任務起點來源</summary>${['dock','kimo','wing'].map(s=>`<a target="_blank" rel="noopener noreferrer" href="${sources[s][1]}">${sources[s][0]}</a>`).join(' · ')}</details>`;
   reader.scrollTop=0;refreshLabels();render();
  }
  function openContext(id){const side=routes[id].nodes.findIndex(n=>n.region===mentorRegion&&n.xy);openLink(id,Math.max(0,side));}
  reader.querySelector('select').addEventListener('change',e=>openLink(e.target.value));
  reader.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.matches('.mg-back')){closeTransit();$('[data-transport]').focus();}else if(b.hasAttribute('data-link-side')){openLink(link,Number(b.dataset.linkSide));reader.querySelector(`[data-link-side="${side}"]`).focus({preventScroll:true});}
  });
  function coord(m){return Array.isArray(m.loc)?m.loc:data.places[m.loc].xy;}
  function selectRegion(key){
   current=key;reg=regions[key];meta=data.regions[reg.key];z=1;pan=[0,0];
   clearProbe(true);imageError.hidden=true;img.src=meta.src;img.alt=reg.title+'地面底圖（與互動地圖相同）';
   panel.querySelectorAll('[data-geo-region]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.geoRegion===key)));
   items=transit?Object.entries(routes).flatMap(([route,r])=>r.nodes.flatMap((m,i)=>m.xy&&m.region===key?[{id:route+':'+i,route,side:i,m,p:surface.project(meta,m.xy)}]:[])):
    Object.entries(reg.marks).map(([id,m])=>({id,m,p:surface.project(meta,coord(m))}));
   if(!transit&&key==='mainland'){
    const n=routes.ruine.nodes[0];
    for(const [id,label,xy,kind] of [['quest-start',start.label,start.xy,start.kind],['ruine:0',n.label,n.xy,n.kind]])items.push({id,extra:true,m:{label,kind},p:surface.project(meta,xy)});
   }
   pinLayer.innerHTML=items.map(({id,m,extra})=>`<button type="button" class="${extra?'mg-extra':'mg-pin'}" ${extra?'data-geo-extra':transit?'data-link-pin':'data-geo-pin'}="${id}" data-kind="${m.kind}"><b></b><span>${!transit&&id==='thunder'?'大迷路入口・傳送':!transit&&id==='mage'?(key==='island'?'小屋・傳送到達':'森林傳送？'):m.label}</span>${!extra&&!transit?checkMark:''}</button>`).join('');
   items.forEach((it,i)=>{
    it.el=pinLayer.children[i];
    it.warp=transit?(routes[it.route].type.includes('傳送')?it.id:null):({thunder:'maze:0',mage:'hut:'+(key==='island'?1:0),'ruine:0':'ruine:0'})[it.id];
    it.el.toggleAttribute('data-warp-label',Boolean(it.warp));
   });
   if(state)refreshLabels();
  }
  function refreshLabels(){
   for(const {el,id,m,route,side:i,extra} of items){
    if(extra){const begin=id==='quest-start';el.firstElementChild.textContent=begin?'旗':'陣';el.setAttribute('aria-label',begin?'砂時鐘任務起點・拉蘭王宮':'傳送：魯伊涅傳送陣');el.setAttribute('aria-pressed',String(begin&&panel.dataset.layer==='start'));continue;}
    if(transit){const r=routes[route];el.firstElementChild.textContent=r.type==='渡船'?'船':r.type.includes('傳送')?'陣':r.type==='地下道'?'道':'門';el.dataset.connected=String(route===link);el.setAttribute('aria-pressed',String(route===link&&i===side));el.setAttribute('aria-label',r.name+' · '+m.label);continue;}
    const n=number(state.order.indexOf(id)+1);
    el.firstElementChild.textContent=n;el.setAttribute('aria-pressed',String(id===state.active));el.dataset.visited=String(state.done.has(id));
    el.setAttribute('aria-label',`第 ${n} 站 · ${m.label} · ${stops[id].skill} · ${kindName[m.kind]}${state.done.has(id)?' · 已訪':''}`);
   }
  }
  // Lay type out in screen pixels AFTER projecting terrain. Adjacent inscriptions get
  // separate lines even if two old coordinates are a few tiles apart.
  function render(){
   if(!current||!stage.clientWidth||!state)return;
   w=stage.clientWidth;h=stage.clientHeight;
   const [bx,by,bw,bh]=meta.contentBounds;
   base=Math.min((w-(w<530?30:98))/bw,(h-44)/bh);
   const s=base*z,limitX=Math.max(0,(bw*s-w)/2)+w*.34,limitY=Math.max(0,(bh*s-h)/2)+h*.30;
   pan[0]=clamp(pan[0],-limitX,limitX);pan[1]=clamp(pan[1],-limitY,limitY);
   ox=w/2-(bx+bw/2)*s+pan[0];oy=h/2-(by+bh/2)*s+pan[1];
   Object.assign(img.style,{left:ox+'px',top:oy+'px',width:meta.width*s+'px',height:meta.height*s+'px'});
   const visible=[];
   for(const item of items){
    item.x=ox+item.p[0]*s;item.y=oy+item.p[1]*s;
    item.el.hidden=item.x<0||item.y<0||item.x>w||item.y>h;if(!item.el.hidden)visible.push(item);
   }
   visible.sort((a,b)=>a.x-b.x);
   const half=Math.ceil(visible.length/2),segs=[],warps=[],compact=h<270;
   stage.classList.toggle('mg-tight',compact);
   function lane(group,left){
    group.sort((a,b)=>a.y-b.y);
    const border=compact?11:17;
    const gap=Math.min(compact?25:34,(h-2*border)/Math.max(1,group.length-1));
    // Pool colliding runs around their actual anchors, rather than pushing every label downwards.
    const runs=[];
    group.forEach((it,i)=>{
     runs.push({from:i,n:1,sum:it.y-i*gap});
     while(runs.length>1){const b=runs.at(-1),a=runs.at(-2);if(a.sum/a.n<=b.sum/b.n)break;a.n+=b.n;a.sum+=b.sum;runs.pop();}
    });
    for(const run of runs){const v=clamp(run.sum/run.n,border,h-border-(group.length-1)*gap);for(let i=run.from;i<run.from+run.n;i++)group[i].ly=v+i*gap;}
    for(const it of group){
     const size=it.el.offsetWidth;
     const rail=z===1&&visible.length>5?w*(w>=600?.255:.32):w/2-5;
     const x=left?clamp(it.x-size-18,4,Math.max(4,rail-size)):clamp(it.x+18,Math.min(w-rail,w-size-4),w-size-4);
     it.el.style.left=x+'px';it.el.style.top=it.ly+'px';
     const edge=left?x+size:x;
     const selected=transit?it.route===link&&it.side===side:it.id===state.active,kind=it.m.kind;
     const p=(v)=>v.toFixed(1),cx=p(it.x),cy=p(it.y);
     segs.push(`<g class="mg-anchor" data-kind="${kind}" data-selected="${selected}" data-visited="${!transit&&state.done.has(it.id)}"><path d="M${cx} ${cy} L${p(edge+(left?8:-8))} ${p(it.ly)} H${p(edge)}"/>${kind==='disputed'?`<rect x="${p(it.x-3.8)}" y="${p(it.y-3.8)}" width="7.6" height="7.6" transform="rotate(45 ${cx} ${cy})"/>`:`<circle cx="${cx}" cy="${cy}" r="${selected?5:3.7}"/>`}</g>`);
     if(it.warp)warps.push(`<use href="#i-warp-pin" class="warp-glyph" data-geo-warp="${it.warp}" x="${p(it.x-15)}" y="${p(it.y-35)}" width="30" height="36"/>`);
     else segs.push(`<circle class="mg-touch" data-geo-target="${it.id}" cx="${cx}" cy="${cy}" r="8"/>`);
    }
   }
   lane(visible.slice(0,half),true);lane(visible.slice(half),false);
   leaders.innerHTML=segs.concat(warps).join('');
   showProbe();
   $('.mg-zoom').textContent=Math.round(100*z)+'%';$('[data-geo-action="out"]').disabled=z===1;$('[data-geo-action="in"]').disabled=z===10;
  }
  function later(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;render();});}
  function zoomAt(next,x=w/2,y=h/2){
   const nz=clamp(next,1,10),f=nz/z;
   pan=[(pan[0]-(x-w/2))*f+(x-w/2),(pan[1]-(y-h/2))*f+(y-h/2)];z=nz;if(z===1)pan=[0,0];render();
  }
  function focusActive(){
   const it=items.find(i=>transit?i.route===link&&i.side===side:i.id===state.active);if(!it||!w||z===1)return;
   if(it.x<30||it.x>w-30||it.y<30||it.y>h-30){pan[0]+=w/2-it.x;pan[1]+=h/2-it.y;render();}
  }
  panel.addEventListener('click',e=>{
   const warp=e.target.closest('[data-geo-warp]');if(warp){const [id,i]=warp.dataset.geoWarp.split(':');openLink(id,Number(i));$('[data-link-pin="'+warp.dataset.geoWarp+'"]')?.focus({preventScroll:true});return;}
   function pick(id){if(id==='quest-start'){showStart();return;}if(transit||id==='ruine:0'){const [route,i]=id.split(':');openLink(route,Number(i));$('[data-link-pin="'+id+'"]')?.focus({preventScroll:true});}else onVisit(id,current);}
   const target=e.target.closest('[data-geo-target]');if(target){pick(target.dataset.geoTarget);return;}
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-transport')){if(transit)closeTransit();else openContext(byStop[state.active]??'ruine');return;}
   if(b.dataset.linkPin){pick(b.dataset.linkPin);return;}
   if(b.dataset.geoExtra){pick(b.dataset.geoExtra);return;}
   if(b.dataset.geoPin){onVisit(b.dataset.geoPin,current);return;}
   if(b.dataset.geoRegion){
    const key=b.dataset.geoRegion;if(transit){if(key!==current){const r=routes[link].nodes.findIndex(n=>n.region===key&&n.xy);if(r!==-1)openLink(link,r);else openLink('ferry',key==='island'?1:0);}return;}if(key!==current)onVisit(regions[key].marks[state.active]?state.active:state.order.find(id=>regions[key].marks[id]),key);
   }else if(b.dataset.geoAction){const a=b.dataset.geoAction;clearProbe();zoomAt(a==='fit'?1:z*(a==='in'?1.5:1/1.5));}
  });
  stage.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey||!e.deltaY)return;e.preventDefault();probeAt(e);const r=stage.getBoundingClientRect();zoomAt(z*(e.deltaY<0?1.2:1/1.2),e.clientX-r.left,e.clientY-r.top);
  },{passive:false});
  stage.addEventListener('keydown',e=>{
   if(e.key==='0')zoomAt(1);else if(['+','=','-'].includes(e.key))zoomAt(z*(e.key==='-'?1/1.5:1.5));
   else if(e.key.startsWith('Arrow')){const d={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];if(!d)return;pan[0]+=d[0];pan[1]+=d[1];render();}else return;e.preventDefault();
  });
  function sample(){
   const pts=[...contacts.values()];if(!pts.length)return null;
   const [a,b=a]=pts;return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.hypot(a[0]-b[0],a[1]-b[1])};
  }
  stage.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   if(e.target.closest('button,[data-geo-target],[data-geo-warp]'))return;
   clearProbe(true);tap=e.pointerType==='touch'&&!contacts.size?[e.pointerId,e.clientX,e.clientY]:null;
   stage.setPointerCapture(e.pointerId);contacts.set(e.pointerId,[e.clientX,e.clientY]);gesture=sample();
  });
  stage.addEventListener('pointermove',e=>{
   if(!contacts.has(e.pointerId)||!gesture){if(e.pointerType!=='touch'&&!contacts.size)probeAt(e);return;}
   if(tap&&Math.hypot(e.clientX-tap[1],e.clientY-tap[2])>6)tap=null;
   contacts.set(e.pointerId,[e.clientX,e.clientY]);const next=sample(),r=stage.getBoundingClientRect();
   if(next.d&&gesture.d)zoomAt(z*next.d/gesture.d,gesture.x-r.left,gesture.y-r.top);
   pan[0]+=next.x-gesture.x;pan[1]+=next.y-gesture.y;gesture=next;later();
  });
  stage.addEventListener('pointerup',e=>{
   if(contacts.has(e.pointerId)&&(e.pointerType!=='touch'||tap?.[0]===e.pointerId&&contacts.size===1))probeAt(e);
   tap=null;
  });
  stage.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')clearProbe();});
  stage.addEventListener('pointercancel',()=>{tap=null;clearProbe();});
  stage.addEventListener('lostpointercapture',e=>{contacts.delete(e.pointerId);gesture=sample();});
  const ro=new ResizeObserver(later);ro.observe(stage);
  return {openLink,openContext,closeTransit,update(s,key,focus=false){state=s;mentorRegion=key;if(transit)return;if(current!==key)selectRegion(key);else refreshLabels();render();if(focus)focusActive();},
   note(key,id){const m=regions[key].marks[id];return {label:m.label,kind:kindName[m.kind],xy:coord(m),text:m.note};},
   resize:render,destroy(){ro.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(probeFrame);}};
 }
 window.LS2MentorGeography={mount,regions};
})();
