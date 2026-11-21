'use strict';
(() => {
 const {stops}=window.LS2MentorGuide;
 // Station names describe the recorded setting, never projected NPC positions.
 const labels={cleric:'王都大聖堂',flame:'租屋拍賣場',sight:'王都西面',chest:'威斯塔村',dodge:'賽斯城',spear:'海賊村外',bow:'釣魚人之屋',axe:'安迪貝密林',thunder:'王都北・大迷路',merchant:'索尼爾城',identify:'狄克村一帶',mage:'魔女之森傳送小屋',ice:'斯溫蒂洞窟',heal:'南滅哈布村',fire:'北滅哈布村',wand:'艾卡神殿',ferry:'拉蘭港渡船上',monk:'魯波依村',sword:'地下都市 B3 酒館'};
 const skills={flame:'炎強',ice:'冰強',thunder:'雷強'};
 const pad=n=>String(n).padStart(2,'0');
 function scene({legs,order,goal,active,done},compact,sw){
  const w=compact?sw:1050,rows=[],paths=[],groups=[];let previous=null,y=0;
  const xLeft=276,xRight=910;
  const path=(d,secondary=false)=>`<path class="mr-track${secondary?' turn':''}" d="${d}" />`;
  legs.forEach(([label,ids,key],r)=>{
   const icon=window.LS2MentorGuide.regions[key][1],short=key==='east'?'王都近郊與密林':label;
   const start=order.indexOf(ids[0])+1, range=pad(start)+' – '+pad(start+ids.length-1);
   y=compact?(r===0?109:y+64):128+r*92;
   const gy=y;
   groups.push(compact?`<g class="mr-group"><rect x="57" y="${gy-28}" width="${w-70}" height="30" rx="3"/><text x="69" y="${gy-7}">${label}</text><text class="mr-range" x="${w-22}" y="${gy-8}" text-anchor="end">${range}</text></g>`:
    `<g class="mr-group"><use href="#i-${icon}" x="20" y="${gy-15}" width="22" height="22"/><text x="52" y="${gy}">${short}</text><text class="mr-range" x="52" y="${gy+20}">第 ${range} 站</text></g>`);
   ids.forEach((id,i)=>{
    const x=compact?30:xLeft+(xRight-xLeft)*(r%2?1-i/Math.max(1,ids.length-1):i/Math.max(1,ids.length-1));
    if(compact)y+=i===0?35:57;
    if(previous){
     const [px,py]=previous;
     if(!compact&&i===0){
      const dir=r%2?1:-1,edge=x+dir*82;
      paths.push(path(`M${px} ${py} H${edge-dir*12} Q${edge} ${py} ${edge} ${py+12} V${y-12} Q${edge} ${y} ${edge-dir*12} ${y} H${x}`,true));
     }else{
      paths.push(path(`M${px} ${py} L${x} ${y}`));
      const ax=(px+x)/2,ay=(py+y)/2,rotation=compact?90:(x<px?180:0);
      paths.push(`<path class="mr-arrow" d="M-4 -4 L1 0 L-4 4" transform="translate(${ax} ${ay}) rotate(${rotation})"/>`);
     }
    }
    previous=[x,y];
    const n=order.indexOf(id)+1,s=stops[id],last=id===goal;
    const sprite=`<image href="assets/mentor-atlas/${s.pic}.gif" x="${compact?32:15}" y="${compact?-22:-34}" width="${compact?37:30}" height="${compact?43:33}" />`;
    const title=labels[id],sub=skills[id]??s.skill;
    rows.push(`<g class="mr-stop" data-station="${id}" role="button" tabindex="0" aria-pressed="${active===id}" aria-label="第 ${n} 站：${title}，${s.skill}${done.has(id)?'，已拜訪':''}${last?'，終點':''}" data-final="${last}" data-done="${done.has(id)}" transform="translate(${x} ${y})">
      <rect class="mr-hit" x="${compact?-20:-83}" y="${compact?-26:-35}" width="${compact?w-49:166}" height="${compact?52:84}" rx="7"/>
      ${sprite}${last?'<circle class="mr-terminal" r="19"/>':''}<circle class="mr-disc" r="14"/>
      <text class="mr-number" y="4.7" text-anchor="middle">${pad(n)}</text>
      ${done.has(id)?'<path class="mr-checkmark" d="M-22 -11 l3 3 6 -7"/>':''}
      <text class="mr-name" x="${compact?81:0}" y="${compact?-1:32}" text-anchor="${compact?'start':'middle'}">${title}</text>
      <text class="mr-skill" x="${compact?81:0}" y="${compact?18:50}" text-anchor="${compact?'start':'middle'}">${last?'終點 · ':''}${sub}</text></g>`);
   });
  });
  const sx=compact?30:xLeft;
  const start=window.LS2MentorGuide.start;
  const origin=`<path class="mr-track turn" d="M${sx} 47 V${compact?130:114}" aria-hidden="true"/>
    <a href="#/maps?region=grenia&amp;layer=quest&amp;mark=${start.id}" aria-label="砂時鐘起點：拉蘭王宮。查看地圖">
    <rect x="${sx-17}" y="7" width="${compact?w-35:430}" height="57" rx="5" fill="#f2ebdb"/>
    <use href="#i-hourglass" x="${sx-10}" y="22" width="21" height="24"/>
    <text x="${sx+24}" y="29" class="mr-name">砂時鐘起點 · 拉蘭王宮 ↗</text>
    <text x="${sx+24}" y="51" class="mr-skill">向二轉神官領取，不計入十九站</text></a>`;
  const h=y+(compact?37:64);
  return {w,h,markup:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="group" aria-label="十九站分區拜訪次序示意圖">
    <g aria-hidden="true">${groups.join('')}${paths.join('')}</g>${origin}${rows.join('')}</svg>`};
 }
 function mount(port,onVisit){
  let data,geometry,key='',factor=1,drag=null,hasDragged=false;
  const paint=()=>{
   if(!port.clientWidth||!data)return;
   const sw=port.clientWidth,compact=sw<780;
   const k=[sw,compact,...data.order,data.active,...data.done].join('-');
   if(k!==key){key=k;geometry=scene(data,compact,sw);port.innerHTML=geometry.markup;}
   const svg=port.firstElementChild,base=compact?sw:Math.min(sw,1440);
   svg.style.width=Math.round(base*factor)+'px';svg.style.height='auto';
  };
  function showSelected(){
   const n=port.querySelector('[aria-pressed=true]');if(!n||!port.clientWidth)return;
   const b=n.getBoundingClientRect(),v=port.getBoundingClientRect();
   if(b.left<v.left||b.right>v.right)port.scrollLeft+=(b.left+b.right-v.left-v.right)/2;
   if(b.top<v.top||b.bottom>v.bottom)port.scrollTop+=(b.top+b.bottom-v.top-v.bottom)/2;
  }
  function zoom(action,ev){
   if(!port.clientWidth)return;
   const v=port.getBoundingClientRect(),old=port.firstElementChild.getBoundingClientRect();
   const px=ev?.clientX??(v.left+v.width/2),py=ev?.clientY??(v.top+v.height/2),rx=(px-old.left)/old.width,ry=(py-old.top)/old.height;
   factor=action==='fit'?1:Math.max(.8,Math.min(3,factor*(action==='plus'?1.25:.8)));paint();
   if(action==='fit'){port.scrollLeft=0;port.scrollTop=0;return;}
   const box=port.firstElementChild.getBoundingClientRect();
   port.scrollLeft+=box.left+rx*box.width-px;port.scrollTop+=box.top+ry*box.height-py;
  }
  port.addEventListener('click',e=>{const t=e.target.closest('[data-station]');if(t&&!hasDragged)onVisit(t.dataset.station,false);});
  port.addEventListener('keydown',e=>{const t=e.target.closest('[data-station]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onVisit(t.dataset.station,true);}});
  port.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||!e.deltaY)return;e.preventDefault();zoom(e.deltaY<0?'plus':'minus',e);},{passive:false});
  port.addEventListener('pointerdown',e=>{hasDragged=false;if(e.button===0&&e.pointerType==='mouse')drag=[e.pointerId,e.clientX,e.clientY,port.scrollLeft,port.scrollTop];});
  port.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag[0])return;const dx=e.clientX-drag[1],dy=e.clientY-drag[2];if(Math.abs(dx)+Math.abs(dy)>5||hasDragged){hasDragged=true;port.setPointerCapture(e.pointerId);port.scrollLeft=drag[3]-dx;port.scrollTop=drag[4]-dy;}});
  port.addEventListener('pointerleave',()=>{if(!hasDragged)drag=null;});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])port.addEventListener(type,()=>{drag=null;});
  const ro=new ResizeObserver(paint);ro.observe(port,{box:'border-box'});
  return {update(state,locate=false){data=state;paint();if(locate)showSelected();},zoom,showSelected,destroy:()=>ro.disconnect()};
 }
 window.LS2MentorChart={mount};
})();
