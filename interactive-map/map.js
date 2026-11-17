'use strict';

const byId = id => document.getElementById(id);
const records = window.atlasRoutes;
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
let active=-1, record, routeVisible=true, pinData=[], arrows=[], view, home, zoom=1, selection=null;

for(const [index,item] of records.entries()) {
  const li=document.createElement('li');
  const button=make('button','','');
  button.type='button';
  button.dataset.index=index;
  button.append(make('span','step-num',String(index+1).padStart(2,'0')),make('span','step-title',item.label));
  button.addEventListener('click',()=>go(index));
  li.append(button);
  byId(index < records.length-1 ? 'floor-list':'tunnel-list').append(li);
  picker.add(new Option(item.label,item.key));
}
picker.addEventListener('change',()=>go(records.findIndex(r=>r.key===picker.value)));

const coordText = p => p ? '東 ' + p[0] + ' · 南 ' + p[1] : '舊圖終點 · 座標待核';
function point(type,title,xy,coords) {
  const button=make('button','pin');
  button.type='button';
  button.dataset.role=type;
  button.setAttribute('aria-label',title);
  button.setAttribute('aria-pressed','false');
  button.append(make('span','pin-mark',type==='entry'?'入':'出'),make('span','pin-label',type==='entry'?'入口':'出口'));
  button.addEventListener('click',()=>type==='exit' && active<records.length-1 ? go(active+1,{moveFocus:true}):locate(type,xy,title));
  pins.append(button);
  pinData.push({button,xy,type});
  const row=make('button','endpoint');
  row.type='button';
  row.dataset.role=type;
  row.setAttribute('aria-pressed','false');
  const detail=make('span','');
  detail.append(make('strong','',title),make('small','',coordText(coords)));
  row.append(make('span','endpoint-type',type==='entry'?'入口':'出口'),detail);
  row.addEventListener('click',()=>locate(type,xy,title));
  byId('endpoints').append(row);
}
function locate(type,xy,title) {
  selection=type;
  for(const btn of document.querySelectorAll('.endpoint, .pin')) btn.setAttribute('aria-pressed',String(btn.dataset.role===type));
  zoom=Math.max(1.55,zoom);
  const w=home.w/zoom,h=home.h/zoom;
  setView(xy[0]-w/2,xy[1]-h/2,w,h);
  say('已定位：'+title);
}
function say(text) { byId('announce').textContent=text; }
function makeLine(points) {
  return points.map((p,i)=>(i?'L':'M')+p.join(',')).join(' ');
}
function paintRoute() {
  trace.replaceChildren();
  arrows=[];
  for(const [part,seg] of record.walking.entries()) {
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
  const pad=(width<460?.055:.1)*Math.max(record.width,record.height);
  let w=record.width+pad*2, h=record.height+pad*2;
  const ratio=width/height;
  if(w/h<ratio) w=h*ratio; else h=w/ratio;
  const prior=view;
  home={x:(record.width-w)/2,y:(record.height-h)/2,w,h};
  const center=prior?[prior.x+prior.w/2, prior.y+prior.h/2]:[record.width/2,record.height/2];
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
      arrow.style.display=(i===middle || (i-middle)%step===0)?'':'none';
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
  for(const btn of document.querySelectorAll('.endpoint, .pin')) btn.setAttribute('aria-pressed','false');
  setView(home.x,home.y,home.w,home.h);
}
function go(index,{updateURL=true,moveFocus=false}={}) {
  if(index<0 || index>=records.length || index===active) return;
  active=index;
  record=records[index];
  view=null;
  zoom=1;
  selection=null;
  byId('map-title').textContent=record.label;
  byId('map-id').textContent=record.id+'.dat';
  byId('detail-heading').textContent=record.mapName;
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
  byId('map-svg-title').textContent=record.mapName+'：紅線由入口指向出口';
  byId('previous').disabled=index===0;
  byId('next').disabled=index===records.length-1;
  byId('next-label').textContent=record.nextLabel || (records[index+1] ? '下一段 · '+records[index+1].label:'路線終點');
  document.querySelectorAll('.floor-rail button').forEach(n=>n.setAttribute('aria-current',Number(n.dataset.index)===index?'step':'false'));
  picker.value=record.key;
  image.setAttribute('width',record.width);
  image.setAttribute('height',record.height);
  byId('map-error').hidden=true;
  image.setAttribute('href','tiles/'+record.id+'.webp');
  pinData=[];
  pins.replaceChildren();
  byId('endpoints').replaceChildren();
  point('entry',record.enter,record.start,record.entry);
  point('exit',record.leave,record.end,record.exit);
  paintRoute();
  measureFit();
  if(updateURL && location.hash!=='#'+record.key) history.pushState(null,'','#'+record.key);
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
  if(event.target.closest('button') || event.ctrlKey) return;
  event.preventDefault();
  zoomAt(Math.exp(-event.deltaY*.002),...at(event.clientX,event.clientY));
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

function fromHash() {
  const hash=location.hash.slice(1);
  const index=records.findIndex(r=>r.key===hash);
  go(index>=0?index:0,{updateURL:false});
}
window.addEventListener('popstate',fromHash);
window.addEventListener('hashchange',fromHash);
fromHash();
new ResizeObserver(()=>{ if(record) measureFit(); }).observe(stage);
