/* World-first atlas. Positions use the Reader's isometric projection, not hand-placed hotspots. */
(() => {
'use strict';
const data=window.LS2WorldData,db=window.LS2,states=new Map(), {entrance:dojo,item:quickItem}=window.LS2Handbook;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const entrances={dojo:{map:'b1-west',name:'地下迷宮・道場入口',note:'完成冒險道場後，才可由同一入口進入地下迷宮。道場室內圖尚未確認。'},manor:{map:'sea-tunnel',name:'海底隧道・洋館入口'},'north-exit':{map:'b1-east',name:'地下迷宮・北口',note:'顯示 B1 東側的舊紅線；實際地面出口觸發格仍待核對。'},landfall:{map:'sea-tunnel',name:'海底隧道・大陸端',note:'紅線保留隆特尼亞 → 葛利尼亞方向；此連結由大陸端進入查看。'}};
const dungeonArchive=window.LS2DungeonArchive;
// These named cave entrances are linked to guide images, not registered DAT transitions.
const archiveEntrances=dungeonArchive?{
 'wind-grenia-709-850':'archive-lake-1',
 'wind-grenia-704-762':'archive-lake-2',
 'wind-grenia-592-346':'archive-limestone-1',
 'wind-grenia-224-570':'archive-farumirazi-1',
}:Object.create(null);
const terrain=window.LS2GreniaTerrain;
const terrainFor=(asset,key)=>{const view=terrain?.views[key];return view&&terrain.mapId===asset.mapId&&view.baseSha256===asset.sha256?view:null;};
const records=db.records.filter(r=>data.places[r.id]);
const byId=new Map(records.map(r=>[r.id,r]));
const type=r=>r.id===terrain?.landmark.id?'landmark':entrances[r.id]?'route':archiveEntrances[r.id]?'archive':/村|城$/.test(r.title)?'village':/洞|道場|迷宮|坑道|礦|遺跡|神殿|地下道|陵墓|之門/.test(r.title)?'dungeon':'landmark';
const typeName={route:'紅線地圖',archive:'洞內攻略原圖',village:'村落／城鎮',dungeon:'內部圖待配對',landmark:'地面地標'};
const typeIcon={route:'cave',archive:'cave',village:'home',dungeon:'cave',landmark:'pin'};
const title=r=>r.id===dojo.id?r.title:entrances[r.id]?.name??r.title;
const link=r=>{
 const key=entrances[r.id]?.map??archiveEntrances[r.id];
 return key?`#/maps/${key}?from=${r.region}&place=${r.id}`:`#/maps/place-${r.id}`;
};
const halfTile=[32,23.5];
const project=(asset,[east,south])=>[(halfTile[0]*(east+south)-asset.origin[0])/asset.divisor,(Math.trunc(halfTile[1]*(south-east))-asset.origin[1])/asset.divisor];
function tileAt(asset,[x,y]){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=asset.width||y>=asset.height)return null;
 const sum=(x*asset.divisor+asset.origin[0])/halfTile[0],diff=(y*asset.divisor+asset.origin[1])/halfTile[1];
 const east=Math.round((sum-diff)/2),south=Math.round((sum+diff)/2),[x0,y0,x1,y1]=asset.crop;
 return east>=x0&&south>=y0&&east<x1&&south<y1?[east,south]:null;
}
const localLink=r=>'#/maps/place-'+r.id;
function shell(region,placeId){
 const local=placeId&&byId.get(placeId),r=data.regions[region];
 const fill=terrainFor(local?data.places[local.id]:r, local?.id??region),terrainLandmark=local&&local.id===terrain?.landmark.id;
 const archiveLink=dungeonArchive?`<a class="world-route-list world-archive-link" href="#/maps/archive">${icon('image')}舊攻略圖</a>`:'';
 const regionLinks=Object.entries(data.regions).map(([key,v])=>`<a data-region="${key}" href="#/maps?region=${key}" ${key===region?'aria-current="page"':''}>${icon('map')}<span>${e(v.title)}<small>${e(v.subtitle)}</small></span></a>`).join('');
 const timeCastleLink=window.mountLS2TimeCastle?`<a href="#/maps/timecastle">${icon('bolt')}<span>時空城<small>樓層地圖</small></span></a>`:'';
 return `<section class="world-shell ${local?'local-world':''}">
 ${!local?`<div class="world-toolbar">
  <nav class="world-regions" aria-label="地圖選擇">${regionLinks}${timeCastleLink}</nav>
  <details class="world-more"><summary>更多地圖</summary><div class="world-map-links"><a class="world-route-list" href="#/maps/routes">${icon('list')}樓層列表</a>${archiveLink}<a class="world-route-list" href="#/entry/quest-explorer">${icon('flag')}二轉導師路線</a></div></details>
 </div>`:''}
 <div class="world-layout"><div class="world-canvas-wrap">
  <div class="world-stage" tabindex="0" aria-label="${e(local?local.title+'地面局部圖':r.title+'大地圖')}，方向鍵平移，+ 或 - 縮放，0 還原" aria-describedby="world-help">
   <img class="world-image" alt="${e(local?local.title+'地面局部圖':r.title+'地面圖')}" draggable="false">
   <div class="world-pins" aria-label="地圖上的地點"></div>
   <div class="world-coordinate"><span>地圖座標（約）</span><output aria-label="X 東、Y 南" aria-live="off">X — · Y —</output></div>
   <p class="world-image-error" hidden>底圖未能載入，仍可使用地點列表。</p>
  </div>
  <div class="world-controls" aria-label="地圖操作"><button type="button" data-map-action="in" aria-label="放大地圖" title="放大">+</button><button type="button" data-map-action="out" aria-label="縮小地圖" title="縮小">−</button><button type="button" data-map-action="reset" aria-label="還原地圖" title="還原">${icon('expand')}</button><span class="world-zoom" aria-live="off">100%</span><div class="world-pan-controls"><button type="button" data-map-action="left" aria-label="向左平移">←</button><button type="button" data-map-action="up" aria-label="向上平移">↑</button><button type="button" data-map-action="down" aria-label="向下平移">↓</button><button type="button" data-map-action="right" aria-label="向右平移">→</button></div></div>
   <p id="world-help" class="world-help">${local?(terrainLandmark?'地面地標，並非傳送入口。':'地面入口周邊，並非建築或迷宮內部圖。'):'選取標記可查看詳情；點選數字可放大附近的地點。'}<span>移動游標或輕點查座標 · 滾輪或雙指縮放</span></p>
 </div>
 ${!local?'<aside class="world-inspector" id="place-inspector" aria-labelledby="place-inspector-title" hidden></aside>':''}
 ${local?`<aside class="world-local-info"><span class="world-kind">${icon(typeIcon[type(local)])}地面局部圖 · ${data.places[local.id].mapId}.dat</span><h2>${e(local.title)}</h2><p class="world-xy">${icon('pin')}東 ${local.xy[0]} · 南 ${local.xy[1]}</p><p>${e(local.summary)}</p>${entrances[local.id]?`<a class="primary" href="${link(local)}">${icon('cave')}進入${entrances[local.id].map==='sea-tunnel'?'海底隧道':'地下迷宮'} ${icon('arrow')}</a>${entrances[local.id].note?`<p class="world-caution">${e(entrances[local.id].note)}</p>`:''}`:terrainLandmark?'<p class="world-caution">只補核實地面；此地標不作傳送入口。</p>':archiveEntrances[local.id]?`<p><a class="primary" href="${link(local)}">${icon('image')}查看洞內攻略圖 ${icon('arrow')}</a></p>`:`<p class="world-caution">${type(local)==='village'?'村落建築的室內圖未配對；目前展示地面入口一帶。':'此地內部圖未確認；目前只有入口周邊。'}</p>`}${local.status==='conflict'?'<p class="world-caution">確切座標尚未確認；圖針僅供定位參考。</p>':''}${!data.places[local.id].hasGroundAtCoordinate?'<p class="world-caution" data-legacy-ground>此落點在備份中沒有地面圖塊；不能視為已驗證位置。</p>':''}<a class="secondary" href="#/entry/${local.id}">相關任務與物品 ${icon('arrow')}</a><a class="world-return" href="#/maps?region=${region}&focus=${local.id}">${icon('map')}返回${e(r.title)}大地圖</a></aside>`:
 `<aside class="world-directory"><form class="world-find" role="search"><label for="world-q">搜尋地點</label><div><input id="world-q" name="q" type="search" placeholder="村名、迷宮或座標…" autocomplete="off"><button type="submit" aria-label="定位搜尋結果">${icon('search')}</button></div></form><label class="world-filter-label" for="world-kind">地點類型<select id="world-kind" name="kind"><option value="">全部地點</option><option value="route">已有紅線地圖</option>${dungeonArchive?'<option value="archive">有洞內攻略圖</option>':''}<option value="village">村落／城鎮</option><option value="dungeon">其他迷宮入口</option><option value="landmark">其他地標</option></select></label><details class="world-place-list" ${matchMedia('(min-width: 901px)').matches?'open':''}><summary><span>地點列表</span><span class="world-count"></span></summary><ul></ul></details><p class="world-list-note">${icon('cave')}${dungeonArchive?'橙色洞口：有紅線或洞內攻略圖':'深綠：可入紅線地圖'}<br>其餘先看地面局部圖；內部圖待配對。</p></aside>`}
 </div><p class="world-data-caution">${icon('map')}<span class="world-legacy-notice">舊版地圖，未經現行遊戲實測；空白區不代表可通行。</span>${fill?'<span class="world-terrain-notice" hidden>保留舊底圖，空白補上核實地面；不代表可通行。</span>':''}</p><details class="reference-disclosure world-reference"><summary>地圖資料來源</summary><div class="reference-body"><p>底圖由 LS2Reader 備份圖塊重建，落點配對舊座標表；局部圖只展示地面，不代表室內圖已確認。${fill?' 葛利尼亞空白處以現行遊戲 #1600 的核實圖塊補地面，未變更任何傳送或行走資料。':''}</p><a href="#/coverage">來源與缺漏 ${icon('arrow')}</a></div></details></section>`;
}
function mount(root,options={}){
 const place=byId.get(options.placeId),region=place?.region??options.region??'londinia',asset=place?data.places[place.id]:data.regions[region];
 if(!asset)throw Error('Unknown world region');root.innerHTML=shell(region,place?.id);
 const more=root.querySelector('.world-more');
 const closeMore=ev=>{if(more?.open&&!more.contains(ev.target))more.open=false;};
 const escapeMore=ev=>{if(ev.key==='Escape'&&more?.open){more.open=false;more.querySelector('summary').focus();}};
 if(more){document.addEventListener('click',closeMore);document.addEventListener('keydown',escapeMore);}
 const stage=root.querySelector('.world-stage'),image=root.querySelector('.world-image'),pins=root.querySelector('.world-pins'),coordinate=root.querySelector('.world-coordinate output');
 const field=!place&&window.LS2WorldFieldmarks,layer=field&&['quest','transit'].includes(options.layer)?options.layer:'all';
 const fieldAll=field?field.marks.filter(m=>m.region===region&&(layer==='all'||m.layer===layer||(layer==='quest'&&m.id==='transit-ruine-0'))):[];
 let fieldSelected=fieldAll.find(m=>m.id===options.mark)?.id??null,fieldRows=[];
 let fieldHost=null;
 if(field){
  fieldHost=document.createElement('div');fieldHost.className='world-fieldmarks';fieldHost.setAttribute('aria-label','傳送及任務地圖標記');stage.append(fieldHost);
  const tools=root.querySelector('.world-toolbar');
  const example=region==='londinia'?'transit-hut-1':'transit-ruine-0';
  const topics=[['all','map','總覽',field.href(region,'all')],['transit','warp-pin','傳送與交通',field.href(region,'transit',example)],['quest','hourglass','砂時鐘任務',field.href('grenia','quest','sand-clock-start')]];
  tools.insertAdjacentHTML('afterend',`<nav class="wf-toolbar" aria-label="地圖主題"><div>${topics.map(([id,sym,label,href])=>`<a class="${id==='quest'?'wf-start':id==='transit'?'wf-find-warp':''}" href="${href}" ${id===layer?'aria-current="page"':''}>${icon(sym)}${label}</a>`).join('')}</div></nav>`);
  if(layer==='quest'){
   const directory=root.querySelector('.world-directory');
   directory.insertAdjacentHTML('afterbegin',`<div class="quest-layer-key"><strong>${region==='grenia'?'任務起點 · 拉蘭王宮':'初始之島 · 拜訪導師'}</strong><label><input type="checkbox" class="wf-all-marks" ${region==='londinia'?'checked':''}>顯示本區全部標記</label></div>`);
   directory.querySelector('input').addEventListener('change',()=>redraw());
  }
  root.querySelector('.wf-find-warp').addEventListener('click',ev=>{
   if(ev.currentTarget.hash!==location.hash||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
   ev.preventDefault();const input=root.querySelector('#world-q');input.value='';input.dispatchEvent(new Event('input'));
   openField(fieldAll.find(m=>m.id===example),true);stage.focus({preventScroll:true});stage.scrollIntoView({block:'nearest'});
  });
  for(const a of tools.querySelectorAll('.world-regions [data-region]'))a.href=field.href(a.dataset.region,layer);
  if(layer!=='all'){root.querySelector('.world-filter-label').hidden=true;root.querySelector('.world-place-list').open=true;}
  root.querySelector('.world-list-note').textContent=layer==='transit'?'圖針標示交通地標，不一定是實際登船或傳送的位置。':layer==='quest'?'兩張地圖合計十九位導師。船上、室內或座標未確認的導師，只標示附近地標。':'有文字的圖針代表傳送點或任務地點；數字圓點表示附近有多個一般地點。';
  if(layer!=='all')root.querySelector('.world-place-list summary span').textContent=layer==='quest'?'起點、導師與傳送':'傳送與交通標記';
  root.querySelector('#world-help').firstChild.textContent=layer==='all'?'選取圖針可查看詳情；點選數字圓點可放大。':layer==='transit'?'虛線連接同區交通地標，並非步行路線。選取虛線或標記以突顯接駁。':'引線連接標籤與地點，不代表步行路線。選取圖針可查看詳情。';
  root.querySelector('#world-q').placeholder=layer==='quest'?'導師、技能或座標…':layer==='transit'?'傳送點、目的地或座標…':'地名、傳送、砂時鐘或座標…';
 }
 const bounds=asset.contentBounds??[0,0,asset.width,asset.height],homeX=bounds[0]+bounds[2]/2,homeY=bounds[1]+bounds[3]/2;
 const key=place?'place-'+place.id:region+(layer==='all'?'':'-'+layer),prior=states.get(key);let width=0,height=0,fit=1,zoom=prior?.zoom??1,cx=prior?.cx??homeX,cy=prior?.cy??homeY;
 const all=records.filter(r=>r.region===region&&(!place||(r.xy[0]>=asset.crop[0]&&r.xy[0]<asset.crop[2]&&r.xy[1]>=asset.crop[1]&&r.xy[1]<asset.crop[3])));
 const inspector=root.querySelector('.world-inspector'),preferred=options.focus??history.state?.ls2MapSelection;
 const canPreview=id=>id===dojo.id||id===quickItem.vendorId;
 let selected=!place&&!fieldSelected&&layer==='all'&&canPreview(preferred)&&byId.get(preferred)?.region===region?preferred:null;
 let filtered=all,q='',kind='',focus=selected??options.focus??place?.id,dead=false,dragged=false,raf=0,hoverPoint=null;
 const fill=terrainFor(asset,place?.id??region);
 image.width=asset.width;image.height=asset.height;
 image.addEventListener('error',()=>{
  if(fill&&image.getAttribute('src')===fill.src){image.src=asset.src;return;}
  root.querySelector('.world-image-error').hidden=false;
 });
 image.addEventListener('load',()=>{
  if(!fill)return;
  const showingFill=image.getAttribute('src')===fill.src;
  root.querySelector('.world-legacy-notice').hidden=showingFill;
  root.querySelector('.world-terrain-notice').hidden=!showingFill;
  const legacyGround=root.querySelector('[data-legacy-ground]');
  if(legacyGround)legacyGround.hidden=showingFill;
 });
 image.src=fill?.src??asset.src;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function save(){states.set(key,{zoom,cx,cy});}
 function transform(){const scale=fit*zoom;return {scale,tx:width/2-cx*scale,ty:height/2-cy*scale};}
 function readCoordinate({x,y}){
  const b=stage.getBoundingClientRect(),sx=x-b.left-stage.clientLeft,sy=y-b.top-stage.clientTop;
  const {scale,tx,ty}=transform();
  const xy=image.naturalWidth&&sx>=0&&sy>=0&&sx<stage.clientWidth&&sy<stage.clientHeight?
   tileAt(asset,[(sx-tx)/scale,(sy-ty)/scale]):null;
  const value=xy?`X ${xy[0]} · Y ${xy[1]}`:'X — · Y —';
  if(coordinate.value!==value)coordinate.value=value;
 }
 image.addEventListener('load',()=>{if(hoverPoint)readCoordinate(hoverPoint);});
 function labelFor(r){return `${title(r)}，${typeName[type(r)]}，東 ${r.xy[0]} 南 ${r.xy[1]}${r.status==='conflict'?'，舊座標有分歧':''}`;}
 function redraw(){
  if(dead||!width||!height)return;
  cx=clamp(cx,0,asset.width);cy=clamp(cy,0,asset.height);const {scale,tx,ty}=transform();
  image.style.transform=`translate(${tx}px,${ty}px) scale(${scale})`;
  root.querySelector('.world-zoom').textContent=Math.round(zoom*100)+'%';
  const active=document.activeElement?.dataset?.worldId,items=filtered.map(r=>{const p=project(asset,r.xy);return {r,x:p[0]*scale+tx,y:p[1]*scale+ty};}).filter(p=>p.x>=-24&&p.x<=width+24&&p.y>=-24&&p.y<=height+24);
  items.sort((a,b)=>(b.r.id===focus)-(a.r.id===focus)||(type(a.r)==='route'?-1:1)-(type(b.r)==='route'?-1:1));
  const groups=[];
  // Keep the dojo discoverable at world scale; nearby points may still cluster with each other.
  const priority=p=>!place&&(p.r.id===dojo.id||p.r.id===selected);
  for(const p of items){const g=priority(p)?null:groups.find(g=>!priority(g.points[0])&&Math.hypot(g.x-p.x,g.y-p.y)<42);if(g){g.points.push(p);}else groups.push({x:p.x,y:p.y,points:[p]});}
  const reserved=groups.filter(g=>priority(g.points[0]));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  // A featured pin should not cover another target. Cluster nearby points at an
  // unobstructed member first; use a leader only when there is no nearby cluster.
  for(const g of [...groups]){
   if(reserved.includes(g)||!reserved.some(r=>distance(r,g)<44))continue;
   const free=groups.filter(other=>other!==g&&!reserved.includes(other)&&reserved.every(r=>distance(r,other)>=44));
   const neighbor=free.sort((a,b)=>distance(a,g)-distance(b,g))[0];
   if(neighbor&&distance(neighbor,g)<76&&g.points[0].r.id!==focus){neighbor.points.push(...g.points);groups.splice(groups.indexOf(g),1);continue;}
   const original={x:g.x,y:g.y};
   for(const [dx,dy] of [[48,0],[-48,0],[0,48],[34,34],[-34,34],[34,-34],[-34,-34],[0,-48],[66,0],[-66,0],[0,66],[0,-66]]){
    const label={x:original.x+dx,y:original.y+dy};
    if(label.x<23||label.x>width-23||label.y<23||label.y>height-23||groups.some(other=>other!==g&&distance(other,label)<44))continue;
    g.x=label.x;g.y=label.y;g.leader=original;break;
   }
  }
  const fragment=document.createDocumentFragment();
  for(const group of groups){
   const {r}=group.points[0],cluster=group.points.length>1&&!place;
   const isPreview=!place&&r.id===dojo.id;
   const a=document.createElement(cluster||isPreview?'button':'a');a.className='world-pin '+(cluster?'is-cluster':type(r))+(r.id===focus?' is-focused':'')+(isPreview?' pin-dojo':'');a.style.left=group.x+'px';a.style.top=group.y+'px';
   a.dataset.worldId=r.id;
   if(cluster){a.type='button';a.setAttribute('aria-label',`放大查看附近 ${group.points.length} 個地點`);a.innerHTML=`<span class="pin-disc">${group.points.length}</span>`;a.addEventListener('click',()=>{const p=project(asset,r.xy);cx=p[0];cy=p[1];zoom=Math.min(64,zoom*2);redraw();});}
   else {
    a.setAttribute('aria-label',labelFor(r));a.title=labelFor(r);a.innerHTML=`<span class="pin-disc">${icon(typeIcon[type(r)])}</span><span class="pin-name">${e(title(r))}</span>`;
    if(isPreview){a.type='button';a.setAttribute('aria-controls','place-inspector');a.setAttribute('aria-expanded',selected===r.id);a.addEventListener('click',()=>openPreview(r));}
    else {a.href=link(r);if(place&&r.id===place.id&&!entrances[r.id]){a.href='#/entry/'+r.id;a.setAttribute('aria-label','查看'+r.title+'的條目詳情');a.title='查看'+r.title+'的條目詳情';}}
   }
   if(group.leader){const dx=group.leader.x-group.x,dy=group.leader.y-group.y;a.classList.add('pin-tethered');a.style.setProperty('--leader-length',Math.hypot(dx,dy)+'px');a.style.setProperty('--leader-angle',Math.atan2(dy,dx)+'rad');}
   fragment.append(a);
  }
  pins.replaceChildren(fragment);
  // Show as many non-overlapping names as fit; hover/focus always reveals the full name.
  const boxes=[];
  for(const pin of pins.children){
   if(!pin.matches('.route,.village,.is-focused'))continue;
   const label=pin.querySelector('.pin-name');if(!label)continue;
   const x=parseFloat(pin.style.left),y=parseFloat(pin.style.top),w=label.offsetWidth,h=label.offsetHeight;
   const b={x:x-w/2,y:y-20-h,w,h};
   if(b.x<5||b.x+w>width-5||b.y<5)continue;
   const overlaps=boxes.some(a=>b.x<a.x+a.w+6&&b.x+b.w+6>a.x&&b.y<a.y+a.h+4&&b.y+b.h+4>a.y);
   const coversPin=groups.some(g=>Math.hypot(g.x-x,g.y-y)>1&&g.x+16>b.x&&g.x-16<b.x+w&&g.y+16>b.y&&g.y-16<b.y+h);
   if((!overlaps&&!coversPin)||pin.matches('.pin-dojo')){pin.classList.add('has-label');boxes.push(b);}
  }
  // Keep keyboard focus after a resize; pointer updates do not steal focus.
  if(active)pins.querySelector(`[data-world-id="${CSS.escape(active)}"]`)?.focus({preventScroll:true});
  const visibleMarks=layer==='quest'&&!q&&!root.querySelector('.wf-all-marks').checked?fieldRows.filter(m=>m.id==='sand-clock-start'||m.id===fieldSelected):fieldRows;
  if(field)field.paint(fieldHost,visibleMarks,xy=>{const [x,y]=project(asset,xy);return [x*scale+tx,y*scale+ty];},width,height,fieldSelected,groups,layer);
  if(hoverPoint)readCoordinate(hoverPoint);
  save();
 }
 function requestDraw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;redraw();});}
 function resize(){const b=stage.getBoundingClientRect();width=b.width;height=b.height;fit=Math.min(width/bounds[2],height/bounds[3])*.94;redraw();}
 function zoomAt(factor,x=width/2,y=height/2,defer=false){
  const next=clamp(zoom*factor,1,64);
  if(!width||!height||next===zoom)return false;
  const t=transform(),px=(x-t.tx)/t.scale,py=(y-t.ty)/t.scale;
  zoom=next;const s=fit*zoom;cx=px-(x-width/2)/s;cy=py-(y-height/2)/s;
  if(defer)requestDraw();else redraw();
  return true;
 }
 function reset(){zoom=1;cx=homeX;cy=homeY;redraw();}
 const buttonFor=id=>pins.querySelector(`[data-world-id="${CSS.escape(id)}"]`);
 function locate(r,interact=true){const p=project(asset,r.xy);cx=p[0];cy=p[1];zoom=Math.max(zoom,region==='grenia'?5:2.2);focus=r.id;redraw();if(interact){buttonFor(r.id)?.focus({preventScroll:true});if(width<650)stage.scrollIntoView({block:'nearest'});}}
 function drawPreview(){
  if(!inspector)return;
  const m=fieldAll.find(m=>m.id===fieldSelected);
  if(m){
   inspector.hidden=false;
   const route=m.route&&field.routes[m.route],other=route?.nodes[1-m.side],otherKey=other?.region==='island'?'londinia':'grenia';
   inspector.innerHTML=`<div class="inspector-heading"><div><h2 id="place-inspector-title" tabindex="-1">${e(m.name)}</h2><p>${icon(m.icon)}${e(m.tag)}</p></div><button class="inspector-close" type="button" aria-label="收起地點快覽">${icon('close')}</button></div>
    ${m.approximate?'':`<p class="wf-xy">東 ${m.xy[0]}　南 ${m.xy[1]}${m.kind==='approximate'?'（約）':''}</p>`}${route?`<p class="wf-destination"><b>${e(route.name)}</b></p>${layer==='transit'&&!other?.xy?'<small>落點未確認，不繪連線。</small>':layer==='transit'&&otherKey!==region?'<small>跨區接駁；請切換地圖查看另一端。</small>':''}`:''}<p>${e(m.note)}</p>
    ${other?(other.xy?`<a class="inspector-secondary" href="${field.href(otherKey,'transit','transit-'+m.route+'-'+(1-m.side))}">地圖定位${m.side?'出發地':'另一端'}：${e(other.label)} ${icon('target')}</a>`:`<p class="wf-missing">${e(other.label)}：抵達位置未確認，地圖不設標記。</p>`):''}
    ${m.shared?`<a class="inspector-secondary" href="${field.href(region,'transit',m.shared)}">${icon('portal')}查看此傳送點的目的地 ${icon('arrow')}</a>`:''}
    <a class="inspector-secondary" href="${e(m.url)}">${e(m.cta)} ${icon('arrow')}</a><details class="wf-sources"><summary>備註：標記來源</summary>${m.refs.map(k=>`<a href="${e(field.sources[k][1])}" target="_blank" rel="noopener noreferrer">${e(field.sources[k][0])}</a>`).join(' · ')}</details>`;
   inspector.querySelector('.inspector-close').addEventListener('click',closePreview);return;
  }
  inspector.hidden=!selected;
  if(!selected){inspector.replaceChildren();return;}
  const r=byId.get(selected),isDojo=r.id===dojo.id;
  const route=isDojo&&window.atlasRoutes.find(m=>m.key===dojo.routeKey);
  inspector.innerHTML=`<div class="inspector-heading"><div><h2 id="place-inspector-title" tabindex="-1">${e(r.title)}</h2><p>${icon('pin')}地面座標 · ${e(isDojo?dojo.coordinate:r.xy.join(', '))}</p></div><button class="inspector-close" type="button" aria-label="收起地點快覽">${icon('close')}</button></div>`+
    (isDojo?`<p class="inspector-prerequisite"><strong>入迷宮前</strong>${e(dojo.prerequisite)}</p><p class="inspector-caution">${e(dojo.caution)}</p><a class="inspector-route" href="${link(r)}" aria-label="查看 B1 西側路線">${route?`<span class="inspector-route-art">${window.LS2Visuals.routeSVG(route)}</span>`:''}<span><strong>查看 B1 西側路線</strong><small>${e(dojo.entrance)} → ${e(dojo.exit)}</small></span>${icon('arrow')}</a><a class="inspector-secondary" href="#/entry/${e(dojo.questId)}">查看道場任務 ${icon('arrow')}</a>`:
    `<p class="inspector-prerequisite">${e(r.summary)}</p>${r.note?`<p class="inspector-caution">${e(r.note)}</p>`:''}<a class="inspector-secondary" href="${link(r)}">開啟拉蘭城局部圖 ${icon('arrow')}</a>`);
  inspector.querySelector('.inspector-close').addEventListener('click',closePreview);
 }
 function rememberPreview(){
  const state={...history.state,ls2MapSelection:selected};
  if(!field){history.replaceState(state,'');return;}
  const [path,query]=location.hash.split('?'),params=new URLSearchParams(query);
  if(fieldSelected)params.set('mark',fieldSelected);else params.delete('mark');
  history.replaceState(state,'',path+(params.size?'?'+params:''));
 }
 function openPreview(r){
  fieldSelected=null;selected=focus=r.id;rememberPreview();redraw();drawPreview();
  inspector.querySelector('h2').focus({preventScroll:true});
  if(matchMedia('(max-width: 900px)').matches)inspector.scrollIntoView({block:'nearest'});
 }
 function closePreview(){
  if(fieldSelected){const id=fieldSelected;fieldSelected=null;rememberPreview();updateDirectory();drawPreview();(fieldHost.querySelector('[data-field="'+CSS.escape(id)+'"]')??stage).focus({preventScroll:true});return;}
  if(!selected)return;
  const id=selected;selected=focus=null;rememberPreview();redraw();drawPreview();
  (buttonFor(id)??stage).focus({preventScroll:false});
 }
 root.addEventListener('keydown',event=>{if(event.key==='Escape'&&(selected||fieldSelected)){event.preventDefault();event.stopPropagation();closePreview();}});
 const actions={in:()=>zoomAt(1.4),out:()=>zoomAt(1/1.4),reset,left:()=>{cx-=width*.22/(fit*zoom);redraw();},right:()=>{cx+=width*.22/(fit*zoom);redraw();},up:()=>{cy-=height*.22/(fit*zoom);redraw();},down:()=>{cy+=height*.22/(fit*zoom);redraw();}};
 root.querySelectorAll('[data-map-action]').forEach(b=>b.addEventListener('click',actions[b.dataset.mapAction]));
 stage.addEventListener('keydown',event=>{if(event.target!==stage)return;const name={'+':'in','=':'in','-':'out','0':'reset',Home:'reset',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[event.key];if(name){event.preventDefault();actions[name]();}});
 // Only take the wheel over the canvas, and only while the map can zoom that way.
 stage.addEventListener('wheel',event=>{
  if(!event.cancelable||event.shiftKey||event.altKey||event.deltaY===0||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
  const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?height:1);
  const b=stage.getBoundingClientRect();
  if(zoomAt(Math.exp(clamp(-pixels*.002,-.45,.45)),event.clientX-b.left,event.clientY-b.top,true))event.preventDefault();
 },{passive:false});
 const pointers=new Map();let pinch=null;
 stage.addEventListener('pointerdown',event=>{if(event.button!==0&&event.pointerType==='mouse')return;dragged=false;pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(!event.target.closest('a,button,[data-anchor-field]'))stage.setPointerCapture(event.pointerId);});
 stage.addEventListener('pointerleave',()=>{hoverPoint=null;});
 stage.addEventListener('pointermove',event=>{
  const now={x:event.clientX,y:event.clientY};
  if(event.pointerType!=='touch'){hoverPoint=now;readCoordinate(now);}
  const before=pointers.get(event.pointerId);if(!before)return;pointers.set(event.pointerId,now);
  if(pointers.size===2){const [a,b]=[...pointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinch){const bounds=stage.getBoundingClientRect();zoomAt(distance/pinch,(a.x+b.x)/2-bounds.left,(a.y+b.y)/2-bounds.top);}pinch=distance;dragged=true;return;}
  const dx=now.x-before.x,dy=now.y-before.y;if(!dragged&&Math.hypot(dx,dy)<3)return;
  dragged=true;cx-=dx/(fit*zoom);cy-=dy/(fit*zoom);requestDraw();
 });
 function end(event){pointers.delete(event.pointerId);pinch=null;}
 stage.addEventListener('pointerup',event=>{
  if(event.pointerType==='touch'&&event.isPrimary&&pointers.has(event.pointerId)&&pointers.size===1&&!dragged){
   hoverPoint=null;readCoordinate({x:event.clientX,y:event.clientY});
  }
  end(event);
 });
 stage.addEventListener('pointercancel',end);stage.addEventListener('lostpointercapture',end);
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
 stage.addEventListener('click',event=>{if(dragged){event.preventDefault();event.stopPropagation();dragged=false;}},true);
 let updateDirectory;
 function openField(m,center=false){
  selected=focus=null;fieldSelected=m.id;rememberPreview();if(center){[cx,cy]=project(asset,m.xy);}
  updateDirectory();drawPreview();inspector.querySelector('h2').focus({preventScroll:true});if(matchMedia('(max-width:900px)').matches)inspector.scrollIntoView({block:'nearest'});
 }
 fieldHost?.addEventListener('click',ev=>{const b=ev.target.closest('[data-field],[data-anchor-field]');if(b)openField(fieldAll.find(m=>m.id===(b.dataset.field??b.dataset.anchorField)));});
 if(!place){
  const input=root.querySelector('#world-q'),select=root.querySelector('#world-kind'),ul=root.querySelector('.world-place-list ul');
  const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[\s,，、·-]/g,'');
  function update(){
   const n=normal(q);filtered=layer==='all'?all.filter(r=>(!kind||type(r)===kind)&&(!n||normal([r.title,title(r),...r.aliases??[],r.xy.join(',')].join(' ')).includes(n))):[];
   fieldRows=kind?[]:fieldAll.filter(m=>(n?normal([m.name,m.aliases,m.xy.join(',')].join(' ')).includes(n):layer!=='all'||m.overview||m.id===fieldSelected));
   root.querySelector('.world-count').textContent=(filtered.length+fieldRows.length)+' 個';
   const markList=fieldRows.map(m=>`<li><a data-field-row="${m.id}" href="${field.href(region,m.layer,m.id)}">${icon(m.icon)}<span><strong>${e(m.name)}</strong><small>${e(m.tag)}</small></span>${icon('target')}</a></li>`).join('');
   ul.innerHTML=markList+filtered.map(r=>`<li><a href="${link(r)}">${icon(typeIcon[type(r)])}<span><strong>${e(title(r))}</strong><small>${typeName[type(r)]}${r.status==='conflict'?' · 座標待核':''}</small></span>${icon('arrow')}</a><button type="button" data-locate="${r.id}" aria-label="在大地圖定位${e(r.title)}" title="在大地圖定位">${icon('target')}</button></li>`).join('')||'<li class="world-empty">找不到符合條件的地點。請嘗試其他名稱或清除篩選。</li>';
   ul.querySelectorAll('[data-locate]').forEach(b=>b.addEventListener('click',()=>locate(byId.get(b.dataset.locate))));redraw();
  }
  updateDirectory=update;
  ul.addEventListener('click',ev=>{const a=ev.target.closest('[data-field-row]');if(a&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();openField(fieldRows.find(m=>m.id===a.dataset.fieldRow),true);}});
  const clearField=()=>{if(fieldSelected){fieldSelected=null;rememberPreview();drawPreview();}};
  input.addEventListener('input',()=>{q=input.value;clearField();update();});select.addEventListener('change',()=>{kind=select.value;clearField();update();});
  root.querySelector('.world-find').addEventListener('submit',event=>{event.preventDefault();if(fieldRows.length)openField(fieldRows[0],true);else if(filtered.length)locate(filtered[0]);});update();
 }
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 if(fieldSelected){const m=fieldAll.find(m=>m.id===fieldSelected),[x,y]=project(asset,m.xy),t=transform();if(x*t.scale+t.tx<18||x*t.scale+t.tx>width-18||y*t.scale+t.ty<18||y*t.scale+t.ty>height-18){cx=x;cy=y;redraw();}}
 if(!fieldSelected&&focus&&!place&&byId.get(focus)?.region===region&&(!prior||(options.focus&&!options.keepView&&canPreview(focus))))locate(byId.get(focus),false);
 drawPreview();
 return {destroy(){save();dead=true;observer.disconnect();cancelAnimationFrame(raf);pointers.clear();document.removeEventListener('click',closeMore);document.removeEventListener('keydown',escapeMore);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);},reset,project:xy=>project(asset,xy)};
}
window.LS2World={mount,data,records,byId,entrances,type,title,link,localLink,project,tileAt};
})();
