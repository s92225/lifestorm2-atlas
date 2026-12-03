'use strict';
(()=>{
 if(document.querySelector('#atlas-feedback'))return;
 const el=document.createElement('aside');el.id='atlas-feedback';el.setAttribute('aria-label','網站意見');
 el.innerHTML=`<button class="fb-launch" aria-label="留下網站意見" aria-expanded="false" aria-controls="fb-form"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v12h-9l-5 4v-4H4z"/><path d="M8 9h8m-8 4h5"/></svg><span>意見</span></button>
 <form id="fb-form" hidden><div class="fb-head"><strong>留下網站意見</strong><button type="button" class="fb-close" aria-label="收起意見視窗">×</button></div>
 <p class="fb-page"></p><button type="button" class="fb-pick">在頁面上標記位置</button><label for="fb-note">你的意見</label><textarea id="fb-note" required maxlength="1600" rows="4" placeholder="例如：這條路線的終點不清楚。"></textarea>
 <small>僅站主可查看。附上頁面及標記位置，不會截圖。</small><p class="fb-status" role="status"></p><button class="fb-send">送出意見</button></form>
 <div class="fb-mask" hidden></div><div class="fb-outline" hidden></div><div class="fb-dot" hidden aria-hidden="true">1</div><div class="fb-selectbar" hidden>點選要標記的位置 <button type="button">取消</button></div>`;
 const $=s=>el.querySelector(s),launch=$('.fb-launch'),form=$('form'),note=$('textarea'),pick=$('.fb-pick'),status=$('.fb-status'),send=$('.fb-send'),mask=$('.fb-mask'),box=$('.fb-outline'),dot=$('.fb-dot'),bar=$('.fb-selectbar');
 document.body.append(el);
 const host=()=>{const h=document.fullscreenElement||document.querySelector('.mentor-lightbox[open]')||document.body;if(el.parentNode!==h)h.append(el);};
 document.addEventListener('fullscreenchange',host);new MutationObserver(host).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true,childList:true});
 let anchor=null,selection=null,id=null,payload=null,picking=false,busy=false,sent=false,replay=false;
 const route=()=>location.hash.startsWith('#/')?location.hash:'#/home';
 const local=['localhost','127.0.0.1'].includes(location.hostname);
 const endpoint=local?'http://127.0.0.1:8768/api/feedback':'/api/feedback';
 const title=()=>document.querySelector('#atlas-subpage:not([hidden]) h1')?.textContent?.trim()||document.title.split('｜')[0];
 const clamp=n=>Math.max(0,Math.min(1,n||0));
 function path(n){
  const bits=[];for(let k=n;k&&k!==document.documentElement;k=k.parentElement){
   if(k.id&&k.id.length<80&&/^[a-zA-Z][\w:-]*$/.test(k.id)){bits.unshift('#'+CSS.escape(k.id));break;}
   const attr=['data-entry','data-geo-pin','data-field','data-world-id','data-station'].find(a=>k.hasAttribute(a));
   if(attr){const key=k.localName+'['+attr+'="'+CSS.escape(k.getAttribute(attr))+'"]';if(document.querySelectorAll(key).length===1){bits.unshift(key);break;}}
   const parent=k.parentElement;if(!parent)break;const tag=k.localName;
   bits.unshift(tag+':nth-of-type('+(1+[...parent.children].filter(v=>v.localName===tag).indexOf(k))+')');
  }return bits.join(' > ').slice(0,1100)||'body';
 }
 function at(x,y){
  let n=document.elementsFromPoint(x,y).find(v=>!el.contains(v)&&v!==document.documentElement);
  if(!n)return null;
  return n.closest('button,a,summary,label,h1,h2,h3,td,th,[data-field],figure')||n;
 }
 function identify(n,x,y){
  const b=n.getBoundingClientRect();const label=n.getAttribute('aria-label')||n.getAttribute('alt')||(!n.matches('input,textarea,select')&&n.textContent.trim().replace(/\s+/g,' ').slice(0,72))||n.localName;
  let address=route();if(n.closest('.mentor-viewer')&&address.startsWith('#/entry/quest-explorer')){
   const params=new URLSearchParams(address.split('?')[1]);for(const [k,v] of Object.entries({goal:document.querySelector('#mentor-goal')?.value,station:document.querySelector('#mentor-jump')?.value,view:n.closest('.mentor-viewer').dataset.mode,region:document.querySelector('[data-geo-region][aria-pressed=true]')?.dataset.geoRegion}))if(v)params.set(k,v);
   address='#/entry/quest-explorer?'+params;
  }
  return {route:address,title:title().slice(0,140)||'樂園圖鑑',label:label.slice(0,120),selector:path(n),x:clamp((x-b.left)/b.width),y:clamp((y-b.top)/b.height),pageY:clamp((scrollY+y)/document.documentElement.scrollHeight),width:innerWidth,height:innerHeight};
 }
 function mark(){
  if(!anchor||!selection||(!replay&&form.hidden&&!picking)){dot.hidden=true;return;}
  const b=anchor.getBoundingClientRect(),x=b.left+b.width*selection.x,y=b.top+b.height*selection.y;
  dot.hidden=x<0||y<0||x>innerWidth||y>innerHeight;dot.style.left=x+'px';dot.style.top=y+'px';
 }
 addEventListener('scroll',mark,true);addEventListener('resize',mark);
 function panel(on){form.hidden=!on;launch.setAttribute('aria-expanded',String(on));$('.fb-page').textContent=selection?'已標記：'+selection.label:'目前頁面：'+title();pick.textContent=selection?'重新標記位置':'在頁面上標記位置';mark();if(on)pick.focus();else launch.focus({preventScroll:true});}
 function reset(){selection=null;anchor=null;id=null;sent=false;replay=false;note.value='';status.textContent='';send.disabled=false;send.textContent='送出意見';note.disabled=false;pick.disabled=false;dot.hidden=true;}
 launch.onclick=()=>{if(sent||replay)reset();panel(form.hidden);};$('.fb-close').onclick=()=>panel(false);
 function selectMode(on){picking=on;mask.hidden=bar.hidden=!on;box.hidden=true;form.hidden=on;launch.hidden=on;if(on){dot.hidden=true;bar.querySelector('button').focus({preventScroll:true});}else panel(true);}
 pick.onclick=()=>selectMode(true);bar.querySelector('button').onclick=()=>selectMode(false);
 mask.onpointermove=e=>{const n=at(e.clientX,e.clientY);if(!n)return;const b=n.getBoundingClientRect();box.hidden=false;Object.assign(box.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});};
 function choose(n,x,y){anchor=n;selection=identify(n,x,y);id=null;selectMode(false);note.focus();}
 mask.onclick=e=>{const n=at(e.clientX,e.clientY);if(n)choose(n,e.clientX,e.clientY);};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(picking||!form.hidden||replay)){e.preventDefault();e.stopImmediatePropagation();if(picking)selectMode(false);else{replay=false;panel(false);}}else if(picking&&e.key==='Enter'&&!el.contains(document.activeElement)&&document.activeElement!==document.body){e.preventDefault();e.stopImmediatePropagation();const n=document.activeElement,b=n.getBoundingClientRect();choose(n,b.left+b.width/2,b.top+b.height/2);}},true);
 note.oninput=()=>{id=null;status.textContent='';};
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||sent||!note.value.trim())return;
  let v=selection;if(!v){v=identify(document.body,innerWidth/2,innerHeight/2);v.label='整個頁面';}
  if(!id){id=crypto.randomUUID();payload=JSON.stringify({...v,id,comment:note.value.trim()});}busy=true;note.disabled=pick.disabled=send.disabled=true;send.textContent='傳送中…';status.textContent='';
  try{const res=await fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:payload,signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error(res.status);const result=await res.json();if(!/^[0-9a-f]{8}$/.test(result.receipt))throw Error();sent=true;send.textContent='已送出';status.textContent='站主已收到這則意見。編號：'+result.receipt;}
  catch(err){status.textContent=err.message==='429'?'留言較多，請稍後重試。':'未能送出，留言仍在此處。請稍後重試。';note.disabled=pick.disabled=send.disabled=false;send.textContent='重新送出';}
  finally{busy=false;}
 };
 addEventListener('hashchange',()=>{if(!picking&&form.hidden&&!selection&&!replay)return;if(picking)selectMode(false);if(!busy){form.hidden=true;launch.hidden=false;launch.setAttribute('aria-expanded','false');reset();}});
 // Private inbox links carry a location only, never the comment.
 const feedbackParams=new URLSearchParams(location.search),token=feedbackParams.get('feedbackPin');
 if(token&&token.length<5500){try{const v=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(token.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));const startRoute=route();setTimeout(()=>{if(route()!==startRoute)return;try{anchor=document.querySelector(v.selector);}catch{}if(anchor){for(let p=anchor.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;}if(!anchor||!anchor.getClientRects().length){scrollTo(0,clamp(v.pageY)*document.documentElement.scrollHeight-innerHeight/2);return;}selection=v;replay=true;anchor.scrollIntoView({block:'center'});const b=anchor.getBoundingClientRect();scrollBy(0,b.top+b.height*clamp(v.y)-innerHeight/2);mark();},320);}catch{}}
 if(!token&&feedbackParams.get('feedback')==='open'){
  // Wait until deferred route rendering finishes so the form names the right page.
  const open=()=>panel(true);
  if(document.readyState==='complete')open();else addEventListener('DOMContentLoaded',open,{once:true});
 }
})();
