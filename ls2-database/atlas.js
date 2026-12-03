'use strict';
window.mountLS2Atlas = function(root, initialKey, onNavigate, {records=window.atlasRoutes,archival=false,gallery=null}={}) {
const floorViewer=Boolean(gallery?.floorViewer),passage=Boolean(gallery?.pairedPassage);
const traced=archival||passage,layered=traced||floorViewer;

const byId = id => root.querySelector('#'+id);
const stage = byId('stage');
const svg = byId('map-svg');
const image = byId('map-image');
const trace = byId('route-layer');
const pins = byId('pins');
const readout = byId('zoom-readout');
const toggle = byId('route-toggle');
const picker = byId('floor-select');
const NS = 'http://www.w3.org/2000/svg';
const makeSvg = (tag,attrs={}) => {
  const node=document.createElementNS(NS,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  return node;
};
const make = (tag,className,txt) => {
  const node=document.createElement(tag);
  node.className=className;
  if(txt!==undefined) node.textContent=txt;
  return node;
};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
let active=-1, record, surface, routeVisible=true, pinData=[], arrows=[], view, home, zoom=1, selection=null, layer=archival&&!passage?'terrain':'archive';
const layerButtons=[];
let branch=null;
const routeMenu=make('label','b3-route-menu','選擇路線');
const routeSelect=document.createElement('select');
routeMenu.append(routeSelect);routeMenu.hidden=true;byId('guidance').before(routeMenu);
const branchLinks=make('div','b3-route-links');
const sourceText=root.querySelector('.sources p');
const mainSourceText=sourceText.textContent;
byId('source-link').after(branchLinks);
routeSelect.addEventListener('change',()=>{
  branch=record.branches.find(r=>r.key===routeSelect.value)||null;
  applySurface();say('已切換：'+(branch?.label||'穿城主線'));
});
if(gallery){
  root.classList.add('atlas-guide-maps');
  root.querySelector('.floor-rail .section-label').textContent=floorViewer?'鬥鷲門樓層':'同組圖檔';
  root.querySelector('.mobile-select label').textContent=floorViewer?'選擇樓層':'選擇原圖';
  root.querySelector('.rail-divider').hidden=true;
  const tunnel=byId('tunnel-list');tunnel.hidden=true;tunnel.previousElementSibling.hidden=true;
  toggle.hidden=true;
  root.querySelector('.detail-top .section-label').textContent=floorViewer?'出入口 · 舊攻略':'原圖標示';
  root.querySelector('.advance').hidden=records.length<2;
  byId('previous').setAttribute('aria-label',floorViewer?'瀏覽上一層':'上一張原圖');
  byId('map-error').textContent='舊攻略圖未能載入，仍可用下方來源連結查看。';
  root.querySelector('.sources summary').textContent='原圖來源';
  root.querySelector('.sources p').textContent='直接保留舊攻略原圖，未與 Reader 底圖配準，亦未作現行版本實測。';
  byId('source-link').textContent='開啟原圖 ↗';
}
if(layered){
  root.classList.add('atlas-source-maps');
  if(archival){
    root.querySelector('.floor-rail .section-label').textContent='地下神殿';
    root.querySelector('.mobile-select label').textContent='選擇樓層';
    byId('previous').setAttribute('aria-label','瀏覽上一層');
  }
  if(traced){
    root.classList.add('atlas-paired-route');
    toggle.setAttribute('aria-label','顯示對位紅線');
    toggle.setAttribute('aria-controls','route-layer');
    byId('mobile-hint').before(toggle);
  }
  if(passage){
    root.classList.add('atlas-passage');
    root.querySelector('.floor-rail').hidden=true;
    root.querySelector('.mobile-select').hidden=true;
    root.querySelector('.detail-top .section-label').hidden=true;
    byId('mobile-hint').textContent='拖移地圖・滾輪／雙指縮放';
  }
  if(floorViewer)root.classList.add('atlas-griffin');
  root.querySelector('.rail-divider').hidden=true;
  const tunnel=byId('tunnel-list');tunnel.hidden=true;tunnel.previousElementSibling.hidden=true;
  toggle.hidden=true;
  const group=make('div','temple-layer-switch');
  group.setAttribute('role','group');group.setAttribute('aria-label','地圖底圖');
  for(const [key,label] of [['archive','攻略原圖'],['terrain','Reader 底圖']]){
    const button=make('button','',label);
    button.type='button';button.dataset.layer=key;
    button.addEventListener('click',()=>{
      if(layer===key)return;
      layer=key;applySurface();say('已切換至'+label);
    });
    group.append(button);layerButtons.push(button);
  }
  root.querySelector('.map-bar').append(group);
  byId('map-error').textContent='無法載入此圖層。請切換圖層，或開啟下方的原圖連結。';
  root.querySelector('.sources p').textContent=floorViewer?'轉場依據原圖編號與座標核對；Reader 底圖僅用來顯示地形，未經現行版本實測。':`紅線標出原圖${passage?'紅線':'黃線'}與 LS2Reader 地形相符的路段，並非遊戲內實測路線。`;
}

for(const [index,item] of records.entries()) {
  const li=document.createElement('li');
  const button=make('button','','');
  button.type='button';
  button.dataset.index=index;
  button.append(make('span','step-num',String(index+1).padStart(2,'0')),make('span','step-title',item.label));
  button.addEventListener('click',()=>go(index));
  li.append(button);
  byId(archival || gallery || index < records.length-1 ? 'floor-list':'tunnel-list').append(li);
  picker.add(new Option(item.label,item.key));
}
picker.addEventListener('change',()=>go(records.findIndex(r=>r.key===picker.value)));

const coordText = p => p ? '東 ' + p[0] + ' · 南 ' + p[1] : '舊圖終點 · 座標待核';
function point(type,title,xy,coords,landmarkIcon) {
  const jumpIndex=floorViewer&&type==='exit'&&record.nextKey?records.findIndex(r=>r.key===record.nextKey):-1;
  const navigate=jumpIndex>=0
    ?()=>go(jumpIndex,{moveFocus:true})
    :()=>locate(type,xy,title);
  if(xy){
    const button=make('button','pin');
    button.type='button';
    button.dataset.role=type;
    button.setAttribute('aria-label',title);
    if(jumpIndex>=0)button.dataset.nextFloor=records[jumpIndex].floor;
    else button.setAttribute('aria-pressed','false');
    const pinLabel=landmarkIcon?title:jumpIndex>=0?'去 B'+records[jumpIndex].floor:type==='entry'?'入口':archival&&record.floor===1?'攻略出口':'出口';
    const mark=make('span','pin-mark',landmarkIcon?'':type==='entry'?'入':'出');
    if(landmarkIcon){
      const icon=makeSvg('svg',{class:'icon','aria-hidden':'true'});
      icon.append(makeSvg('use',{href:'#i-'+landmarkIcon}));
      mark.append(icon);
    }
    button.append(mark,make('span','pin-label',pinLabel));
    button.addEventListener('click',()=>type==='exit' && !layered && active<records.length-1 ? go(active+1,{moveFocus:true}):navigate());
    pins.append(button);
    pinData.push({button,xy,type});
  }
  const row=make(xy?'button':'div','endpoint');
  if(xy){
    row.type='button';row.dataset.role=type;
    if(jumpIndex>=0)row.dataset.nextFloor=records[jumpIndex].floor;
    else row.setAttribute('aria-pressed','false');
    row.addEventListener('click',navigate);
  }
  const detail=make('span','');
  detail.append(make('strong','',title),make('small','',coordText(coords)));
  row.append(make('span','endpoint-type',landmarkIcon?'地標':type==='entry'?'入口':'出口'),detail);
  if(jumpIndex>=0)row.append(make('span','transfer-cue','→'));
  byId('endpoints').append(row);
}
function locate(type,xy,title) {
  selection=type;
  for(const btn of root.querySelectorAll('.endpoint[aria-pressed], .pin[aria-pressed]')) btn.setAttribute('aria-pressed',String(btn.dataset.role===type));
  zoom=Math.max(1.55,zoom);
  const w=home.w/zoom,h=home.h/zoom;
  setView(xy[0]-w/2,xy[1]-h/2,w,h);
  say('已定位：'+title);
}
function say(text) { byId('announce').textContent=text; }
function makeLine(points) {
  return points.map((p,i)=>(i?'L':'M')+p.join(',')).join(' ');
}
function paintRoute(segments) {
  trace.replaceChildren();
  arrows=[];
  for(const [part,seg] of segments.entries()) {
    const d=makeLine(seg.points);
    if(!seg.gap) trace.append(makeSvg('path',{d,class:'route-under'}));
    const line=makeSvg('path',{d,class:'route-top'+(seg.gap?' route-gap':'')});
    trace.append(line);
    const len=line.getTotalLength();
    if(!seg.gap && len>23) {
      const count=clamp(Math.round(len/84),1,8);
      for(let i=1;i<=count;i++) {
        const cur=len*i/(count+1);
        const at=line.getPointAtLength(cur), ahead=line.getPointAtLength(cur+2), behind=line.getPointAtLength(cur-2);
        const angle=Math.atan2(ahead.y-behind.y,ahead.x-behind.x)*180/Math.PI;
        const arrow=makeSvg('g',{class:'route-arrow'});
        arrow.append(
          makeSvg('path',{d:'M-4 -5L3 0L-4 5',stroke:'#291a13','stroke-width':6}),
          makeSvg('path',{d:'M-4 -5L3 0L-4 5',stroke:'#ffd1bd','stroke-width':2})
        );
        trace.append(arrow);
        arrows.push({arrow,x:at.x,y:at.y,angle,i,count,len});
      }
    }
    if(record.portals.length && part>0){
      const [x,y]=seg.points[0];
      const label=makeSvg('g',{class:'part-label'});
      label.append(
        makeSvg('circle',{r:8,cx:0,cy:-10,fill:'#211f18',stroke:'#ffd2a4','stroke-width':1}),
        makeSvg('text',{x:0,y:-9.5,'text-anchor':'middle','dominant-baseline':'middle',fill:'#ffd2a4','font-size':10})
      );
      label.lastChild.textContent=part+1;
      trace.append(label);
      arrows.push({arrow:label,x,y,angle:0});
    }
  }
  for(const [x,y] of record.portals) {
    const portal=makeSvg('circle',{cx:x,cy:y,r:7,fill:'none',stroke:'#ffd2a4','stroke-width':2,'stroke-dasharray':'2 2','vector-effect':'non-scaling-stroke'});
    trace.append(portal);
  }
  trace.style.display=routeVisible?'':'none';
}
function measureFit() {
  const width=stage.clientWidth,height=stage.clientHeight;
  if(!width||!height) return;
  const pad=(width<460?.055:.1)*Math.max(surface.width,surface.height);
  let w=surface.width+pad*2, h=surface.height+pad*2;
  const ratio=width/height;
  if(w/h<ratio) w=h*ratio; else h=w/ratio;
  const prior=view;
  home={x:(surface.width-w)/2,y:(surface.height-h)/2,w,h};
  const center=prior?[prior.x+prior.w/2, prior.y+prior.h/2]:[surface.width/2,surface.height/2];
  setView(center[0]-w/(zoom*2), center[1]-h/(zoom*2), w/zoom,h/zoom);
}
function setView(x,y,w,h) {
  const bleedX=home.w*.05,bleedY=home.h*.05;
  x=clamp(x,home.x-bleedX,home.x+home.w-w+bleedX);
  y=clamp(y,home.y-bleedY,home.y+home.h-h+bleedY);
  view={x,y,w,h};
  svg.setAttribute('viewBox',[x,y,w,h].join(' '));
  const ratio=w/stage.clientWidth;
  for(const {arrow,x:tx,y:ty,angle,i,count,len} of arrows) {
    if(len) {
      const step=Math.max(1,Math.ceil(36/((len/(count+1))/ratio)));
      const middle=Math.ceil(count/2);
      arrow.style.display=(!traced || len/ratio>=32) && (i===middle || (i-middle)%step===0)?'':'none';
    }
    arrow.setAttribute('transform',['translate('+tx+' '+ty+')','rotate('+angle+')','scale('+ratio+')'].join(' '));
  }
  for(const {button,xy} of pinData) {
    const u=(xy[0]-x)/w,v=(xy[1]-y)/h;
    button.hidden=u<.018 || v<.023 || u>.982 || v>.977;
    button.style.left=(u*100)+'%';
    button.style.top=(v*100)+'%';
  }
  readout.textContent=Math.round(zoom*100)+'%';
  byId('zoom-out').disabled=zoom<=1.001;
  byId('zoom-in').disabled=zoom>=4.999;
}
function at(clientX,clientY) {
  const b=stage.getBoundingClientRect();
  return [(clientX-b.left)/b.width,(clientY-b.top)/b.height];
}
function zoomAt(factor,u=.5,v=.5) {
  if(!view) return;
  const old=view;
  zoom=clamp(zoom*factor,1,5);
  const w=home.w/zoom,h=home.h/zoom;
  setView(old.x+(old.w-w)*u,old.y+(old.h-h)*v,w,h);
}
function reset() {
  zoom=1;
  selection=null;
  for(const btn of root.querySelectorAll('.endpoint[aria-pressed], .pin[aria-pressed]')) btn.setAttribute('aria-pressed','false');
  setView(home.x,home.y,home.w,home.h);
}
function applySurface(){
  surface=layered?record[layer]:record;
  const verifiedSegments=traced&&layer==='terrain'?(record.terrainWalking??[]):[];
  const hasVerifiedRoute=verifiedSegments.length>0;
  view=null;zoom=1;selection=null;
  for(const button of layerButtons)button.setAttribute('aria-pressed',String(button.dataset.layer===layer));
  if(layered){
    root.dataset.mapLayer=layer;
    byId('notice').hidden=false;
    byId('notice').textContent=floorViewer
      ?(layer==='archive'?(record.shared?'共用原圖也顯示其他樓層的編號；只有本層的標記可供選取。':'編號與原圖一致。圖中的紫色區域是地形，不是步行路線。'):'Reader 底圖僅顯示地形；空白處不代表可以通行。')
      :passage?(layer==='archive'?'原圖上的紅線表示行走方向。選取地標可查看位置。':'被山壁遮擋或無法對位的路段留白。完整紅線請見「攻略原圖」。')
      :((layer==='archive'?'黃線保留舊圖原貌。':hasVerifiedRoute?'缺格、受遮擋或無法對位的路段留白。完整黃線請見「攻略原圖」。':'本層尚無可確認的路線。底圖上的空白處不代表可以通行。')
         +(record.floor===1?' B1 黃線終點與出口座標不符，兩者之間的路線尚未確認。':''));
    const key=root.querySelector('.map-key span:first-child');
    if(floorViewer)key.textContent=layer==='archive'?record.markLabel:'Reader 底圖・無步行線';
    else {
      const copy=layer==='archive'?(passage?'原圖紅線':'原圖黃線'):hasVerifiedRoute?`已對位 ${verifiedSegments.length} 段・缺段留白`:'Reader 底圖・無對位路線';
      key.replaceChildren(...(layer==='archive'||hasVerifiedRoute?[make('i','key-route')]:[]),document.createTextNode(copy));
      toggle.hidden=!hasVerifiedRoute;
    }
  }
  if(gallery&&!layered){
    const key=root.querySelector('.map-key span:first-child');
    key.replaceChildren(...(record.marks==='route'?[make('i','key-route')]:[]),document.createTextNode(record.markLabel));
  }
  byId('map-svg-title').textContent=record.mapName+(layered?(layer==='archive'?'：攻略原圖':'：Reader 備份底圖'+(hasVerifiedRoute?'，只有已對位紅線段落':'')):gallery?'：'+record.markLabel:'：紅線由入口指向出口');
  if(floorViewer||passage)byId('map-id').textContent=surface.caption;
  image.setAttribute('width',surface.width);
  image.setAttribute('height',surface.height);
  byId('map-error').hidden=true;
  image.setAttribute('href',surface.src??'../interactive-map/tiles/'+record.id+'.webp');
  pinData=[];pins.replaceChildren();byId('endpoints').replaceChildren();
  if(record.branches){
    byId('guidance').textContent=branch?.guidance||record.guidance;
    byId('notice').hidden=false;
    byId('notice').textContent=branch?'紅線按遊戲地形可行格推算，未經真人實走；標記是舊攻略狩獵區參考，不是固定出怪或掉落點。':record.notice;
    if(branch)byId('map-svg-title').textContent=record.mapName+'：從 B2 西側入口前往'+branch.label;
    sourceText.textContent=branch?'區域座標來自舊攻略；路線使用遊戲公開 1005 地圖的可行格，不包含即時怪物或其他角色。':mainSourceText;
  }
  if(passage){
    for(const m of record.landmarks)point(m.key,m.name,m[layer],m.xy,m.key==='hut'?'home':'pin');
  }else if(!gallery||floorViewer){
    point('entry',record.enter,branch?record.branchStart:surface.start,record.entry);
    if(!branch)point('exit',record.leave,surface.end,record.exit);
    for(const m of branch?.pins??(record.branches||[]).map(r=>r.pins[0]))
      point(m.key,m.title,m.pixel,m.xy,'pin');
  }
  // The full ink trace is in guide-image coordinates. Never project it onto the DAT.
  const sourceRoute=passage&&layer==='archive';
  if(passage)toggle.setAttribute('aria-label',sourceRoute?'強調原圖紅線':'顯示對位紅線');
  if(sourceRoute){toggle.hidden=false;byId('notice').textContent='箭頭沿原圖紅線指示方向。關閉強調後仍可看見原圖上的細線。';}
  paintRoute(branch?branch.walking:sourceRoute?record.archiveWalking:traced?verifiedSegments:record.walking);
  measureFit();
}
function go(index,{updateURL=true,moveFocus=false}={}) {
  if(index<0 || index>=records.length || index===active) return;
  active=index;
  record=records[index];
  branch=null;routeMenu.hidden=!record.branches;routeSelect.replaceChildren();branchLinks.replaceChildren();
  if(!layered&&!gallery)sourceText.textContent=mainSourceText;
  if(record.branches){
    routeSelect.add(new Option('穿城主線','main'));
    for(const b of record.branches)routeSelect.add(new Option(b.label,b.key));
    for(const [label,url] of record.branchSources){
      const link=make('a','',label+' ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';branchLinks.append(link);
    }
  }
  view=null;
  zoom=1;
  selection=null;
  byId('map-title').textContent=record.label;
  byId('map-id').textContent=gallery?'攻略原圖':record.id+'.dat';
  byId('detail-heading').textContent=passage?'已核對地標':record.mapName;
  byId('guidance').textContent=record.guidance;
  byId('notice').hidden=!record.notice;
  byId('notice').textContent=record.notice||'';
  byId('source-link').href=record.source;
  byId('jump-key').hidden=!record.portals.length;
  byId('gap-key').hidden=!record.walking.some(s=>s.gap);
  byId('transfer-control').hidden=!record.portals.length;
  byId('transfer-buttons').replaceChildren();
  if(record.portals.length) for(const [i,segment] of record.walking.entries()){
    const b=make('button','transfer-button',String(i+1));
    b.type='button';
    b.setAttribute('aria-label','定位第 '+(i+1)+' 段');
    b.addEventListener('click',()=>{
      locate('part',segment.points[0],'第 '+(i+1)+' 段');
    });
    byId('transfer-buttons').append(b);
  }
  byId('previous').disabled=index===0;
  byId('next').disabled=index===records.length-1;
  byId('next-label').textContent=record.nextLabel || (records[index+1] ? (gallery?'下一張 · ':'下一段 · ')+records[index+1].label:gallery?'已到最後一張':'路線終點');
  root.querySelectorAll('.floor-rail button').forEach(n=>n.setAttribute('aria-current',Number(n.dataset.index)===index?'step':'false'));
  picker.value=record.key;
  applySurface();
  if(updateURL) onNavigate(record.key);
  if(moveFocus) stage.focus({preventScroll:true});
  say('已切換至'+record.mapName);
}
image.addEventListener('error',()=>{byId('map-error').hidden=false;});
image.addEventListener('load',()=>{byId('map-error').hidden=true;});
toggle.addEventListener('click',()=>{
  routeVisible=!routeVisible;
  toggle.setAttribute('aria-pressed',String(routeVisible));
  byId('toggle-status').textContent=routeVisible?'顯示':'隱藏';
  trace.style.display=routeVisible?'':'none';
  say(routeVisible?'已顯示紅線':'已隱藏紅線');
});
byId('previous').addEventListener('click',()=>go(active-1,{moveFocus:true}));
byId('next').addEventListener('click',()=>go(active+1,{moveFocus:true}));
byId('zoom-in').addEventListener('click',()=>zoomAt(1.3));
byId('zoom-out').addEventListener('click',()=>zoomAt(1/1.3));
byId('zoom-reset').addEventListener('click',reset);
stage.addEventListener('wheel',event=>{
  if(!event.cancelable||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY)||(event.deltaY>0?zoom<=1:zoom>=5))return;
  const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?stage.clientHeight:1);
  event.preventDefault();
  zoomAt(Math.exp(clamp(-pixels*.002,-.45,.45)),...at(event.clientX,event.clientY));
},{passive:false});
stage.addEventListener('keydown',event=>{
  if(event.target!==stage || !view) return;
  const vals={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(event.key==='+'||event.key==='=') zoomAt(1.3);
  else if(event.key==='-') zoomAt(1/1.3);
  else if(event.key==='0') reset();
  else if(vals[event.key]) { const [dx,dy]=vals[event.key];setView(view.x+dx*.1*view.w,view.y+dy*.1*view.h,view.w,view.h); }
  else return;
  event.preventDefault();
});

const pointers=new Map();
const measurePointers=()=>{
  const [a,b]=pointers.values();
  return b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.hypot(a.x-b.x,a.y-b.y)} : {...a,length:0};
};
stage.addEventListener('pointerdown',event=>{
  if(event.target.closest('button') || event.button!==0 || pointers.size>=2) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  stage.classList.add('dragging');
});
stage.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId)||!view) return;
  const before=measurePointers();
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  const after=measurePointers();
  if(before.length>5&&after.length>5) zoomAt(after.length/before.length,...at(before.x,before.y));
  const dx=(before.x-after.x)*view.w/stage.clientWidth,dy=(before.y-after.y)*view.h/stage.clientHeight;
  setView(view.x+dx,view.y+dy,view.w,view.h);
});
for(const type of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(type,event=>{
  pointers.delete(event.pointerId);
  if(!pointers.size) stage.classList.remove('dragging');
});

const start=records.findIndex(r=>r.key===initialKey);
go(start>=0?start:0,{updateURL:false});
const observer=new ResizeObserver(()=>{if(record) measureFit();});observer.observe(stage);
return {go(key){const i=records.findIndex(r=>r.key===key);go(i<0?0:i,{updateURL:false});},destroy(){observer.disconnect();}};
};
