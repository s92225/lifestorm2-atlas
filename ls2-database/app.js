'use strict';
(() => {
const atlasHome=document.getElementById('atlas-home');
const db=window.LS2, lookup=new Map(db.records.map(r=>[r.id,r])), main=document.getElementById('atlas-subpage')??document.getElementById('content');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>`<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const visuals=window.LS2Visuals;
const handbook=window.LS2Handbook, quickItem=handbook.item;
const pages={home:['首頁',null],maps:['互動地圖','map'],places:['地點','place'],quests:['任務','quest'],items:['物品與裝備','item'],monsters:['怪物','monster'],systems:['系統與技能','system'],coverage:['收錄進度',null]};
const kindPage=kind=>Object.keys(pages).find(p=>pages[p][1]===kind);
const count=kind=>db.records.filter(r=>r.kind===kind).length;
const href=(page,params={})=>'#/'+page+(Object.keys(params).length?'?'+new URLSearchParams(params):'');
const sourceLink=id=>`<a href="${e(db.sources[id].url)}" target="_blank" rel="noopener noreferrer">${e(db.sources[id].name)} ${icon('external')}</a>`;
const rankStages=[['quest-adventurer','一轉'],['quest-explorer','二轉'],['quest-hero','三轉']].filter(([id])=>lookup.has(id));
const rankIds=new Set(rankStages.map(([id])=>id));
const rankLinks=(compact=false)=>rankStages.map(([id,label])=>`<a href="#/entry/${id}"><b>${label}</b><span>${e(compact?lookup.get(id).title.split('→').pop().trim():lookup.get(id).title.replace(/^升階[：:]\s*/,''))}</span>${!compact&&lookup.get(id).questPreview?`<small class="rank-preview">${e(lookup.get(id).questPreview.condition)} · ${e(lookup.get(id).questPreview.reward)}</small>`:''}</a>`).join('');
const rankMenu=document.querySelector('[data-rank-menu]');
if(rankMenu)rankMenu.innerHTML='<strong>轉職任務</strong><div class="rank-links">'+rankLinks(true)+'</div>';
const status=r=>`<span class="status" data-status="${e(r.status)}">${e(db.statuses[r.status])}</span>`;
const depth=r=>r.depth==='basic'?'基本欄位已收錄':'已整理內容';
const xy=p=>p?`東 ${p[0]} · 南 ${p[1]}`:'未收錄';
const groupNames={place:'相關地點',map:'相關地圖',quest:'相關任務',item:'相關物品',monster:'相關怪物',system:'相關系統'};
const normalized=s=>String(s??'').normalize('NFKC').toLowerCase().replaceAll('葛莉尼亞','葛利尼亞').replace(/[\s\p{P}\p{S}]+/gu,'');
const searchIndex=db.records.map(r=>({r,title:normalized(r.title),aliases:(r.aliases??[]).map(normalized),body:normalized([r.title,...r.aliases??[],r.tag,r.area,db.regions[r.region],r.summary,r.mapId,...(r.facts??[]).flat(),...(r.mentors??[]).flat(),...r.steps??[],...r.communityPromotion?.search??[],r.equipment?.family,r.equipment?.tier,r.equipment?.stats,...(window.LS2Resistance?.terms(r)??[]),...(r.acquisition?.methods??[]).map(m=>m.text),...(r.acquisition?.notes??[]).flat()].filter(Boolean).join(' ')),coords:[r.xy,r.entrance,r.exit,...(r.variants??[]).map(v=>v.xy)].filter(Boolean)}));
let route,atlas=null,atlasGroup='',world=null,mentorPlanner=null,activePath='',currentURL=location.hash,ignoreScroll=false;
const templeTraces=new Map((window.LS2TempleRoutes?.floors??[]).map(r=>[r.id,r]));
const templeRoutes=(window.LS2TempleMaps??[]).map(r=>{
 const trace=templeTraces.get(r.id);
 const positioned=trace&&trace.sourceSha256===r.archive.sha256&&trace.readerSha256===r.terrain.sha256&&trace.datSha256===r.evidence.sourceDatSha256;
 return {...r,key:'temple-b'+r.floor,label:'B'+r.floor,mapName:'地下神殿 B'+r.floor,
  guidance:'此路線從隆特尼亞通往賽雷特。出入口座標未經現行版本實測。',
  enter:r.floor===1?'由隆特尼亞一側進入':'從 B'+(r.floor-1)+' 往下層',
  leave:r.floor===1?'前往 B2（出口座標未確認）':r.floor===10?'前往賽雷特':'往 B'+(r.floor+1),
  walking:[],portals:[],source:r.archive.url,originalPage:r.source,
  terrainWalking:positioned?trace.walking:[],
  nextLabel:r.floor===10?'已到最後一層':'切換至 B'+(r.floor+1)};
});
const archive=window.LS2DungeonArchive;
const griffin=window.LS2GriffinMaps;
const govan=window.LS2GovanMap;
const griffinKey=floor=>'archive-underwater-'+floor;
const griffinFloors=(griffin?.floors??[]).map(({floor,map,inbound,outbound})=>{
 const m=griffin.maps[map],level='B'+floor,shared=m.shared.length>1?m.shared.map(n=>'B'+n).join('／')+' 共用':'B3 專用';
 const next=outbound.forward?'B'+outbound.forward:null;
 return {floor,key:griffinKey(floor),label:level+' · '+m.name,mapName:level+' '+m.name,id:m.id,
  archive:{...m.archive,start:inbound.archive,end:outbound.archive,caption:'原圖 '+map+' · '+shared},
  terrain:{...m.terrain,start:inbound.terrain,end:outbound.terrain,caption:m.id+'.dat · '+shared},
  shared:m.shared.length>1,source:m.archive.url,marks:'markers',entry:inbound.xy,exit:outbound.xy,
  markLabel:'僅標示出入口・無步行線',
  enter:floor===1?'由老人地下道進入':'由 B'+(floor-1)+' 到達 · 原圖 '+inbound.mark,
  leave:next?'去 '+next+' · 原圖 '+outbound.mark:'出口往地面',
  guidance:next?'選取出口可查看 '+next+'。入口標記只表示位置，反向通行尚未確認。':'此出口通往地面；地面上的抵達位置尚未確認。',
  nextKey:next?griffinKey(outbound.forward):null,nextLabel:next?'切換至 '+next:'已到最後一層',
  walking:[],portals:[]};
});
const archiveMarks={route:'原圖有畫線',markers:'原圖有標記',plan:'樓層底圖'};
const archiveGroups=(archive?.groups??[]).map(g=>{
 if(g.key==='underwater'&&griffinFloors.length)
  return {...g,floorViewer:true,note:'五層共用三張原圖。選取已確認的出口可切換樓層；步行路線尚未確認。',maps:griffinFloors};
 const m=g.maps[0];
 if(g.key==='govan'&&govan?.evidence.archiveSha256===m.sha256){
  return {...g,pairedPassage:true,note:'沿攻略原圖的連續紅線，從下方向右側的門前進。Reader 底圖只供核對其中兩段。',
   maps:[{...m,id:govan.id,label:'山脈通道',mapName:g.name,archive:{...m,caption:'舊攻略原圖'},
    archiveWalking:govan.archiveWalking,terrain:{...govan.terrain,caption:govan.id+'.dat'},terrainWalking:govan.walking,landmarks:govan.landmarks,
    guidance:'選取地標可定位。箭頭指向門的一側，但傳送目的地尚未確認。',source:m.url,walking:[],portals:[]}]};
 }
 return {...g,maps:g.maps.map(m=>({...m,mapName:m.label,markLabel:archiveMarks[m.marks],guidance:m.marks==='route'?'色線只標示本圖範圍內的路段，不提供即時導航。':m.marks==='markers'?'圖中只標示地點，地點之間的步行路線尚未確認。':'此圖只顯示地形；完整路線尚未確認。',source:m.url,walking:[],portals:[]}))};
});
const archiveByKey=new Map(archiveGroups.flatMap(g=>g.maps.map(m=>[m.key,g])));
const routeFamily=key=>archiveByKey.has(key)?'archive-'+archiveByKey.get(key).key:templeRoutes.some(r=>r.key===key)?'temple':window.atlasRoutes.some(r=>r.key===key)?'legacy':'';
const scrollPositions=new Map();history.scrollRestoration='manual';
const nav=document.getElementById('site-nav');
const navLink=(key,name)=>`<a href="#/${key}" data-page="${key}">${icon(({home:'book',maps:'map',places:'pin',quests:'flag',items:'sword',monsters:'target',systems:'book',coverage:'grid'})[key])}<span>${name}</span></a>`;
if(!atlasHome)nav.innerHTML=`<div class="section-tabs">${navLink('home','攻略圖鑑')}${navLink('maps','地圖')}</div><div class="nav-directory"><button type="button" id="menu-toggle" aria-expanded="false" aria-controls="site-directory">${icon('grid')}分類</button><div class="directory-links" id="site-directory" hidden>${Object.entries(pages).slice(2).map(([key,[name]])=>navLink(key,name)).join('')}</div></div>`;
function readRoute(){
 let raw=location.hash.slice(1);
 if(atlasHome&&!raw.startsWith('/'))return {page:'home',params:new URLSearchParams()};
 if(raw.includes('=')&&!raw.startsWith('/')){
  const p=new URLSearchParams(raw),id=p.get('entry');raw=lookup.has(id)?'/entry/'+id:p.get('q')?'/search?q='+encodeURIComponent(p.get('q')):'/'+(kindPage(p.get('kind'))||'home');
  history.replaceState(null,'','#'+raw);
 }
 const [path,q='']=raw.replace(/^\//,'').split('?'),parts=path.split('/');
 const ice=window.LS2IceBlack,retired=parts[0]==='maps'&&parts[1]?.startsWith('place-')&&parts[1].slice(6);
 if(retired&&[ice.islandId,ice.templeId].includes(retired)){
  history.replaceState(history.state,'','#/entry/'+retired);
  return {page:'entry',id:retired,params:new URLSearchParams()};
 }
 return {page:parts[0]||'home',id:parts[1],params:new URLSearchParams(q)};
}
function head(title,description,action=''){return `<header class="page-head"><div><h1 tabindex="-1">${e(title)}</h1><p>${e(description)}</p></div>${action}</header>`;}
function crumb(parts){return `<nav class="breadcrumb" aria-label="所在位置"><a href="#/home">首頁</a>${parts.map(([name,url])=>`<span aria-hidden="true">/</span>${url?`<a href="${url}">${e(name)}</a>`:`<span aria-current="page">${e(name)}</span>`}`).join('')}</nav>`;}
function gaps(kind){return `<details class="reference-disclosure list-coverage"><summary>收錄範圍與待補資料</summary><div class="reference-body"><p>${e(db.gaps[kind])}</p><a href="#/coverage">查看收錄進度 →</a></div></details>`;}
let homeGuideOpen=false;
function home(){
 const examples=[quickItem.id,handbook.entrance.id,'scale'].map(id=>lookup.get(id).title);
 const plates=[quickItem.id,'wood-staff','life-gem'].map(id=>lookup.get(id)).filter(r=>r.art);
 main.innerHTML=`<div class="catalogue-home">
 <section class="catalogue-cover" aria-labelledby="catalogue-title">
  <div class="catalogue-intro">
   <h1 id="catalogue-title" tabindex="-1">原版攻略圖鑑</h1>
   <p>查閱裝備數值、任務流程與舊地名。</p>
   <div id="catalogue-search-slot"></div>
   <div class="catalogue-examples" aria-label="搜尋例子"><span>試搜</span>${examples.map(name=>`<button type="button" data-example="${e(name)}">${e(name)}</button>`).join('')}</div>
  </div>
  <figure class="catalogue-plate"><div class="plate-illustrations">${plates.map(r=>`<div class="plate-art" data-plate="${e(r.id)}"><img src="${e(r.art.src)}" width="${r.art.width}" height="${r.art.height}" alt="${e(r.title)}"></div>`).join('')}</div><figcaption>原站物品配圖</figcaption></figure>
 </section>
 <div class="catalogue-paths">
  <a class="catalogue-browse" href="#/items">${icon('sword')}瀏覽物品圖鑑 ${icon('arrow')}</a>
  <details class="hub-guide" ${homeGuideOpen?'open':''}>
   <summary>${icon('flag')}<span>新手入門攻略</span>${icon('arrow')}</summary>
   <ol>${[['quest-dojo','通過冒險道場'],['quest-cross','前往拉蘭城'],['quest-adventurer','升為冒險者']].map(([id,title])=>`<li><a href="#/entry/${id}">${title}${icon('arrow')}</a></li>`).join('')}</ol>
  </details>
 </div></div>`;
 main.querySelector('#catalogue-search-slot').append(globalSearch);
 main.querySelectorAll('[data-example]').forEach(b=>b.addEventListener('click',()=>{query.value=b.dataset.example;if(document.activeElement===query)searchPreview();else query.focus();}));
 const guide=main.querySelector('.hub-guide');guide.addEventListener('toggle',()=>{if(guide.isConnected)homeGuideOpen=guide.open;});
}
function filterRecords(kind,params){
 const q=params.get('q')??'',n=normalized(q),coord=q.normalize('NFKC').trim().match(/^(?:東\s*)?\(?\s*(\d{1,4})(?:\s*[,，、/·-]\s*|\s+|\s*南\s*)(?:南\s*)?(\d{1,4})\s*\)?$/u);
 let view=searchIndex.filter(({r})=>(!kind||r.kind===kind)&&(!params.get('region')||r.region===params.get('region'))&&(!params.get('tag')||(r.equipment?.family??r.tag??'其他')===params.get('tag'))&&(!params.get('tier')||r.equipment?.tier===params.get('tier'))&&(!params.get('depth')||r.depth===params.get('depth')));
 if(coord)return view.filter(o=>o.coords.some(p=>p[0]===+coord[1]&&p[1]===+coord[2])).map(o=>o.r);
 if(n){const score=o=>o.title===n?100:o.aliases.includes(n)?90:o.title.includes(n)?80:o.aliases.some(a=>a.includes(n))?70:o.r.mapId&&String(o.r.mapId)===n?60:o.body.includes(n)?20:0;view=view.map(o=>({...o,score:score(o)})).filter(o=>o.score).sort((a,b)=>b.score-a.score);}
 return view.map(o=>o.r);
}
function select(name,label,values){return `<label>${label}<select name="${name}" data-filter><option value="">全部${label}</option>${values.map(([v,l])=>`<option value="${e(v)}" ${route.params.get(name)===v?'selected':''}>${e(l)}</option>`).join('')}</select></label>`;}
function itemCard(r){
 const stats=visuals.stats(r),tier=r.equipment?.tier;
 return `<a class="record-row item-card" href="#/entry/${r.id}"><div class="item-card-top"><span>${e(r.equipment?.family??r.tag??'道具')}</span>${tier?`<span class="tier" data-tier="${tier}"><i></i>${tier}</span>`:''}</div><div class="item-art">${visuals.thumbnail(r,'gallery')}${!r.art?`<span class="no-original" title="暫無對應原圖">${icon('image')}<span class="sr">暫無對應原圖</span></span>`:''}</div><div class="record-name"><strong>${e(r.title)}</strong></div><div class="card-stats">${stats||`<span class="subtle">${e(r.equipment?.stats??(r.tag==='魔石'?'魔法素材':'任務相關'))}</span>`}</div><div class="item-card-foot">${r.equipment?`<span class="price" aria-label="原表價格 ${e(r.equipment.price??'未記錄')}">${icon('coin')}${e(r.equipment.price??'未記價')}</span>`:`<span class="item-role">${icon(visuals.categoryIcon(r))}${e(r.tag??'道具')}</span>`}${icon('arrow')}</div></a>`;
}
function quickItems(){
 const choices=[['','全部','grid'],['任務道具','任務','flag'],...Object.entries(visuals.weaponIcons).map(([family,i])=>[family,family,i]),['魔石','魔石','gem']];
 return `<nav class="item-families" aria-label="按物品圖示分類">${choices.map(([tag,label,i])=>{
   const samples={'弓':'彈弓','劍':'長劍','槍':'竹槍','斧':'釘槌','杖':'木杖','爪':'手套'};
   const example=db.records.find(r=>r.art&&r.equipment?.family===tag&&r.title===samples[tag])??db.records.find(r=>r.art&&r.equipment?.family===tag);
   const next={...Object.fromEntries(route.params)};delete next.p;
   if(tag)next.tag=tag;else delete next.tag;
   if(tag&&!visuals.weaponIcons[tag])delete next.tier;
   return `<a href="${href('items',next)}" ${((route.params.get('tag')??'')===tag)?'aria-current="true"':''} aria-label="${e(tag||'全部物品')}">${example?`<img src="${e(example.art.src)}" width="35" height="34" alt="">`:icon(i)}<span>${e(label)}</span></a>`;
 }).join('')}</nav>`;
}
function listPage(page){
 const kind=pages[page]?.[1],isSearch=page==='search',title=isSearch?'全站搜尋':pages[page][0],p=route.params;
 const groupRanks=page==='quests'&&rankStages.length&&!['q','region','tag','depth'].some(k=>p.get(k));
 const matches=filterRecords(kind,p),filtered=groupRanks?matches.filter(r=>!rankIds.has(r.id)):matches,size=16,total=filtered.length;
 const gallery=kind==='item'&&p.get('view')!=='list';
 // Original-picture entries first only in the unqueried item catalogue, never in search ranking.
 if(kind==='item'&&!p.get('q'))filtered.sort((a,b)=>Number(!!b.art)-Number(!!a.art));
 const current=Math.max(1,Math.min(Math.ceil(total/size)||1,Number(p.get('p'))||1)),shown=filtered.slice((current-1)*size,current*size);
 const tags=[...new Set(db.records.filter(r=>!kind||r.kind===kind).map(r=>r.equipment?.family??r.tag??'其他'))];
 const questTags=kind==='quest'&&window.LS2QuestResearch?select('tag','任務類型',tags.map(t=>[t,t])):'';
 const modes=kind==='item'?`<div class="view-modes" aria-label="顯示方式"><button type="button" data-view="gallery" aria-label="圖鑑模式" title="圖鑑模式" aria-pressed="${gallery}">${icon('grid')}</button><button type="button" data-view="list" aria-label="列表模式" title="列表模式" aria-pressed="${!gallery}">${icon('list')}</button></div>`:'';
 main.innerHTML=crumb([[title]])+head(title,isSearch?'搜尋名稱、別名、地圖編號或 XY 座標。':({places:'城鎮、入口與座標。',quests:'流程、前置條件與相關物品。',items:'原版配圖與舊版數值；選取條目可查看詳情。',monsters:'出沒地點與已知掉落。',systems:'角色、操作與遊戲規則。'}[page]),modes)+
 (groupRanks?`<section class="rank-feature" aria-labelledby="rank-heading"><h2 id="rank-heading">轉職任務</h2><nav class="rank-links" aria-label="按升階次序查看任務">${rankLinks()}</nav></section>`:'')+
 (kind==='item'?quickItems():'')+
 `<form class="filters" id="list-filter" role="search"><label class="query-label">${isSearch?'搜尋全站':'搜尋此分類'}<div class="filter-search"><input name="q" type="search" value="${e(p.get('q')??'')}" placeholder="名稱或座標…" autocomplete="off"><button type="submit" aria-label="搜尋此列表">${icon('search')}</button></div></label>`+
 `<button type="button" class="filter-toggle" aria-label="展開或收合篩選" title="篩選" aria-expanded="false">${icon('filter')}${['region','tag','tier','depth'].filter(k=>p.get(k)).length||''}</button>`+questTags+select('region','區域',Object.entries(db.regions))+(kind==='item'?select('tag','類型',tags.map(t=>[t,t]))+select('tier','色階',['白色','黃色','紫色','藍色'].map(t=>[t,t])):'')+select('depth','收錄程度',[['curated','已整理內容'],['basic','基本欄位']])+`<a class="reset" href="#/${page}" aria-label="清除篩選" title="清除篩選">${icon('close')}<span class="sr">清除篩選</span></a></form>`+
 (groupRanks?'<h2 class="rank-other-title">其他任務</h2>':'')+
 `<div class="list-summary"><p role="status">${total} 筆結果${total?` · ${(current-1)*size+1}–${Math.min(current*size,total)}`:''}</p><span>${kind==='item'?`原版配圖 · 缺圖以分類圖示表示`:'點選條目查看詳情'}</span></div>`+
 (total?(gallery?`<div class="item-gallery">${shown.map(itemCard).join('')}</div>`:`<div class="record-list ${kind==='quest'?'quest-list':''}">${shown.map(r=>`<a class="record-row" href="#/entry/${r.id}"><div class="record-identity">${visuals.thumbnail(r)}<div class="record-name"><strong>${e(r.title)}</strong><small>${e(isSearch?db.types[r.kind].label+' · ':'')}${e(r.tag??r.area??db.types[r.kind].label)} · ${e(db.regions[r.region])}</small></div></div><p class="row-description">${e(r.equipment?.stats??r.summary)}</p>${kind==='quest'&&r.questPreview?`<span class="quest-facts"><span><small>${r.id==='quest-cross'?'完成後':'獎勵'}</small>${e(r.questPreview.reward)}</span><span><small>條件</small>${e(r.questPreview.condition)}</span></span>`:`<span class="row-fact">${r.xy?`${icon('pin')}${e(xy(r.xy))}`:r.equipment?`${icon('coin')}${e(r.equipment.price??'未記價')}`:r.mapId?r.mapId+'.dat':e(depth(r))}</span><span class="row-state">${status(r)}</span>`}<span class="row-action" aria-hidden="true">${icon('arrow')}</span></a>`).join('')}</div>`):`<div class="empty"><h2>找不到符合條件的資料</h2><p>試下別名或移除篩選。未收錄不代表遊戲內不存在。</p><a class="secondary" href="#/${page}">清除搜尋與篩選</a></div>`)+
 (total>size?`<nav class="pagination" aria-label="列表分頁">${current>1?`<a class="secondary" href="${pageHref(page,{p:current-1})}" aria-label="上一頁" title="上一頁"><span class="back-arrow">${icon('arrow')}</span></a>`:'<span></span>'}<span>${current} / ${Math.ceil(total/size)}</span>${current*size<total?`<a class="secondary" href="${pageHref(page,{p:current+1})}" aria-label="下一頁" title="下一頁">${icon('arrow')}</a>`:'<span></span>'}</nav>`:'')+(kind?gaps(kind):'');
 main.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{location.hash=pageHref(page,{view:button.dataset.view});}));
 const form=document.getElementById('list-filter'),submit=event=>{event?.preventDefault();const params=Object.fromEntries([...new FormData(form)].filter(([,v])=>v));if(p.get('view'))params.view=p.get('view');location.hash=href(page,params);};
 form.addEventListener('submit',submit);form.querySelectorAll('[data-filter]').forEach(el=>el.addEventListener('change',()=>submit()));
 form.querySelector('.filter-toggle').addEventListener('click',event=>{const expanded=form.classList.toggle('expanded');event.currentTarget.setAttribute('aria-expanded',expanded);});
}
function pageHref(page,changes){return href(page,{...Object.fromEntries(route.params),...changes});}
const vendorHref=()=>href('maps',{region:quickItem.vendorRegion,focus:quickItem.vendorId});
function relationLink(id){const r=lookup.get(id);return r?`<a class="relation-link" href="#/entry/${r.id}">${visuals.thumbnail(r)}<span class="relation-copy"><span class="relation-type">${e(({item:'物品',system:'系統'})[r.kind]??db.types[r.kind].label)}</span><strong>${e(r.title)}</strong></span>${icon('arrow')}</a>`:'';}
function entryReferences(r){
 const seen=new Set(),sources=r.sources.filter(id=>{const url=db.sources[id].url;if(seen.has(url))return false;seen.add(url);return true;});
 return `<details class="reference-disclosure evidence"><summary>資料來源與版本備註</summary><div class="reference-body"><p>${status(r)}${depth(r)} · ${r.depth==='basic'?'目前只有基本欄位，不代表攻略或取得方式已確認。':'保留舊資料記錄；「已對照」不等於現行遊戲實測。'}</p>${r.equipment?'<p>武器色階按原表保留；部分原表將紫色階也寫作「冒險者」，未擅自改名。</p>':''}${r.art?'<p>配圖取自原網站，部分物品外觀共用；未作遊戲內逐件驗證。圖片版權屬原權利人所有。</p>':''}${r.variants?.length?`<ul>${r.variants.map(v=>`<li>${e(xy(v.xy))} · ${sourceLink(v.source)}</li>`).join('')}</ul>`:''}<ul>${sources.map(id=>`<li>${sourceLink(id)}</li>`).join('')}</ul>${r.art?`<a href="${e(r.art.page)}" target="_blank" rel="noopener noreferrer">配圖來源 ${icon('external')}</a>`:''}</div></details>`;
}
function equipmentEntry(r, equipment, fields, groups, incoming){
 const quick=r.id===quickItem.id,artwork=visuals.feature(r);
 const relations=groups.map(([name,ids])=>`<section class="relation-group"><h3>${e(name)}</h3>${ids.map(relationLink).join('')}</section>`).join('')+(incoming.length?`<section class="relation-group incoming"><h3>哪些條目提到這裡</h3>${incoming.map(o=>relationLink(o.id)).join('')}</section>`:'');
 const drawer=(title,body,cls='')=>`<details class="reference-disclosure catalogue-drawer ${cls}"><summary>${title}</summary><div class="reference-body">${body}</div></details>`;
 main.innerHTML=crumb([['物品與裝備','#/items'],[r.title]])+`<div class="catalogue-entry">
  <article class="detail-main catalogue-item-leaf${artwork?'':' no-art'}">
   ${artwork}
   <div class="catalogue-item-summary"><h1 tabindex="-1">${e(r.title)}</h1><p class="catalogue-item-family">${e(r.tag)}${r.equipment.tier?' · '+e(r.equipment.tier):''} · ${e(db.regions[r.region])}</p>
   ${!r.mentors&&r.aliases?.length?`<p class="aliases">別名：${e(r.aliases.join('、'))}</p>`:''}
   ${['partial','conflict'].includes(r.status)?status(r):''}
   ${!artwork?`<p class="equipment-no-art">${icon(visuals.categoryIcon(r))}暫無對應原圖</p>`:''}
   <dl class="catalogue-item-values">${equipment.values.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
   <p>${e(quick?quickItem.vendorNote:r.summary)}</p>
   ${quick?`<a class="quick-target" href="${vendorHref()}">${icon('pin')}地圖定位：${e(quickItem.vendorName)} ${icon('arrow')}</a>`:''}</div>
   ${equipment.uncertain.length?`<p class="caution">${e(equipment.uncertain.join('、'))}的記錄不一致，確切數值未確認。</p>`:''}
  </article>
  ${visuals.resistance(r,'h2')}
  ${visuals.acquisition(r,'h2')}
  ${r.note?`<p class="important-note">${e(r.note)}</p>`:''}
  ${equipment.supplementary.length?drawer('備註：補充與差異',`<dl class="facts">${equipment.supplementary.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`,'equipment-supplementary'):''}
  ${fields.length?drawer('原表欄位',`<dl class="facts">${fields.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`,'original-fields'):''}
  ${relations?drawer('相關條目',relations,'related-panel'):''}
  ${entryReferences(r)}
 </div>`;
 document.title=r.title+'｜樂園資料庫';
}
function detail(id){
 const r=lookup.get(id);if(!r){notFound();return;}const category=kindPage(r.kind),fields=[];
 if(window.LS2AtlasCatalogue&&(r.stone||r.recipe||r.skill||r.id==='word-magic')){location.replace('#/catalogue/'+(r.skill?'skills':r.stone?'magic-stones':r.recipe?'spells':'systems')+'?entry='+encodeURIComponent(r.id));return;}
 if(r.mapId)fields.push(['地圖編號',r.mapId+'.dat']);
 if(r.xy||r.kind==='place')fields.push(['主座標',xy(r.xy)]);
 if(r.kind==='map')fields.push(['入口座標',xy(r.entrance)],['出口座標',r.exit?xy(r.exit):'觸發格待核對']);
 if(r.variants?.length)fields.push(['座標差異','位置記錄不一致，確切座標未確認。']);
 const equipment=r.equipment?visuals.equipmentDetails(r,quickItem):null;
 fields.push(...(equipment?.originalFields??r.facts??[]));
 const declared=db.relations[r.id];
 const groups=declared?.every(g=>Array.isArray(g)&&Array.isArray(g[1]))?declared:Object.keys(db.types).map(k=>[groupNames[k],(r.related??[]).filter(id=>lookup.get(id)?.kind===k)]).filter(([,ids])=>ids.length);
 const known=new Set(groups.flatMap(([,ids])=>ids)),incoming=db.records.filter(o=>o.id!==r.id&&!known.has(o.id)&&(o.related??[]).includes(r.id));
 if(equipment){equipmentEntry(r,equipment,fields,groups,incoming);return;}
 const guided=r.id==='quest-explorer'&&r.mentors&&window.LS2MentorPlanner;
 const heroGuide=window.LS2QuestResearch?.heroGuide?.(r,e,icon)??'';
 const currentPromotion=window.LS2CommunityNotes?.promotion(r,e)??'';
 const journey=guided?`<section id="mentor-planner" aria-labelledby="mentor-title"></section><section class="rank-journey" aria-label="二轉任務三步驟"><ol>
  <li>${icon('hourglass')}<div><small>01 · 領取任務</small><b>拉蘭王宮</b><span>向二轉神官領取砂時鐘。</span></div></li>
  <li>${icon('map')}<div><small>02 · 七個遊戲日內</small><b>拜訪首十八位導師</b><span>將目標技能的導師留到最後。</span></div></li>
  <li>${icon('flag')}<div><small>03 · 第十九站</small><b>學習第四項技能</b><span>與目標導師交談。</span></div></li></ol></section>
`:''; 
 main.innerHTML=crumb([[pages[category][0],'#/'+category],[r.title]])+
 `<div class="detail-title"><div><p class="type-label">${icon(db.types[r.kind].icon)}${e(db.types[r.kind].label)} · ${e(db.regions[r.region])}</p><h1 tabindex="-1">${e(r.title)}</h1>${!r.mentors&&r.aliases?.length?`<p class="aliases">別名：${e(r.aliases.join('、'))}</p>`:''}</div>${['partial','conflict','disputed'].includes(r.status)?status(r):''}</div>`+
 (guided?currentPromotion+journey+(window.LS2QuestResearch?.rankEffects(r,e)??'')+'<details class="journey-notes"><summary>完整任務資料與相關條目</summary>':'')+
 `<div class="detail-layout"><article class="detail-main"><div class="visual-overview ${visuals.context(r)?.kind??'no-art'}">${visuals.feature(r)}<div><p class="detail-intro">${e(r.summary)}</p></div></div>${r.map?`<a class="primary map-cta" href="#/maps/${r.map}">${icon('map')}在本站地圖查看路線 ${icon('arrow')}</a>`:''}`+
 (window.LS2World.byId.has(r.id)&&visuals.context(r)?.kind!=='ground'?`<a class="secondary world-record-cta" href="#/maps/place-${r.id}">${icon('map')}查看地面局部圖 ${icon('arrow')}</a>`:'')+
 (r.id===window.LS2IceBlack.islandId?'<a class="secondary map-cta" href="'+e(window.LS2IceBlack.gate.href)+'">'+icon('pin')+'查看葛莉尼亞黑門觸發位置（落點未核實）</a>':'')+
 (guided?'':currentPromotion)+heroGuide+
 (r.mentors&&window.LS2MentorPlanner?'':window.LS2QuestResearch?.rankEffects(r,e)??'')+
 (!heroGuide&&r.steps?.length?`<section class="detail-section"><h2>任務流程</h2><ol class="quest-steps">${r.steps.map(s=>`<li>${e(s)}</li>`).join('')}</ol></section>`:'')+
 (fields.length?`<section class="detail-section"><h2>基本資料</h2><dl class="facts">${fields.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></section>`:'')+
 (window.LS2QuestResearch?.roster(r,e)??'')+(window.LS2QuestResearch?.accounts(r,e)??'')+
 (r.note?`<p class="important-note">${e(r.note)}</p>`:'')+
 `</article>`+
 `<aside class="related-panel" aria-labelledby="related-title"><h2 id="related-title">與這個條目的關係</h2>${groups.map(([name,ids])=>`<section class="relation-group"><h3>${e(name)}</h3>${ids.map(relationLink).join('')}</section>`).join('')||'<p class="empty-small">尚未整理關聯，並不代表沒有相關內容。</p>'}${incoming.length?`<section class="relation-group incoming"><h3>哪些條目提到這裡</h3>${incoming.map(o=>relationLink(o.id)).join('')}</section>`:''}</aside></div>`+entryReferences(r)+(guided?'</details>':'');
 const plannerRoot=main.querySelector('#mentor-planner');
 if(plannerRoot)mentorPlanner=window.LS2MentorPlanner.mount(plannerRoot,r.mentors,route.params);
 document.title=r.title+'｜樂園資料庫';
}
function dungeonOrigin(){const r=window.LS2World.byId.get(route.params.get('place'));return r&&r.region===route.params.get('from')?r:null;}
function worldBack(){if(routeFamily(route.id)==='temple')return '#/maps/routes';const r=dungeonOrigin();return r?'#/maps?region='+r.region+'&focus='+r.id+(r.id===handbook.entrance.id?'&view=last':''):archiveByKey.has(route.id)?'#/maps/archive':'#/maps';}
function dungeonHref(key){const r=routeFamily(key)==='temple'?null:dungeonOrigin();return '#/maps/'+key+(r?'?from='+r.region+'&place='+r.id:'');}
function worldPage(placeId){
 const ice=window.LS2IceBlack;
 const w=window.LS2World,r=placeId&&w.byId.get(placeId),region=r?.region??route.params.get('region')??'londinia';
 if((placeId&&!r)||!w.data.regions[region]){notFound();return;}
 main.innerHTML=crumb(r?[['世界地圖','#/maps'],[db.regions[region],'#/maps?region='+region],[r.title]]:[['互動地圖']])+head(r?r.title:'互動地圖',r?'地面局部圖；室內地圖另行配對。':archive?'查看村落、迷宮入口、步行路線及攻略原圖。':'查看村落、迷宮入口與紅線路線。',r?`<a class="secondary" href="#/maps?region=${region}&focus=${r.id}">${icon('map')}返回大地圖</a>`:'')+'<div id="world-root"></div>';
 world=w.mount(main.querySelector('#world-root'),{region,placeId:r?.id,focus:route.params.get('focus'),layer:route.params.get('layer'),mark:route.params.get('mark')??(region==='grenia'&&route.params.get('focus')===ice.islandId?'black-gate':null),keepView:route.params.get('view')==='last'});
 document.title=(r?r.title+'地圖':db.regions[region]+'大地圖')+'｜樂園資料庫';
}
function archiveDirectory(){
 const total=archive.groups.reduce((sum,g)=>sum+g.maps.length,0);
 const aliases={lake:'湖洞 湖之洞窟',limestone:'鍾乳洞 鐘乳石洞',farumirazi:'法魯拉夏洞窟',ice:'冰之角 冰角',govan:'哥旺山脈',akka:'阿卡神殿',ideira:'伊特拉洞窟 伊迪拉洞窟',gate:'探求之門'};
 main.innerHTML=crumb([['世界地圖','#/maps'],['舊攻略圖']])+head('舊攻略圖',`${archiveGroups.length} 組 · ${total} 張原圖。分為路線圖、地點標記圖和樓層底圖。`,`<a class="secondary" href="#/maps">${icon('map')}返回大地圖</a>`)+
 `<section class="dungeon-directory" aria-label="舊攻略圖目錄">
 <div class="dungeon-filter"><label for="dungeon-q">搜尋洞穴或樓層<input id="dungeon-q" type="search" placeholder="例：湖的洞窟、B3、法魯拉夏" autocomplete="off"></label>
 <label for="dungeon-mark">圖檔種類<select id="dungeon-mark"><option value="">全部圖檔</option>${Object.entries(archiveMarks).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label></div>
 <details class="dungeon-gaps"><summary>尚未收錄地圖的洞穴 <span id="dungeon-gap-count"></span></summary><ul id="dungeon-missing"></ul></details>
 <div id="dungeon-results"></div><p class="sr" role="status" id="dungeon-live"></p>
 </section>`;
 const input=main.querySelector('#dungeon-q'),kind=main.querySelector('#dungeon-mark'),rows=main.querySelector('#dungeon-results');
 const gaps=main.querySelector('.dungeon-gaps'), missing=main.querySelector('#dungeon-missing'),count=main.querySelector('#dungeon-gap-count'), announcer=main.querySelector('#dungeon-live');
 function draw(){
  const terms=input.value.trim().split(/\s+/u).map(normalized).filter(Boolean),k=kind.value;
  const matches=archiveGroups.map(g=>{
   const name=normalized(g.name+' '+(aliases[g.key]??''));
   const maps=g.maps.filter(m=>(!k||m.marks===k)&&terms.every(q=>name.includes(q)||normalized(m.label).includes(q)));
   return maps.length?{g,maps}:null;
  }).filter(Boolean);
  rows.innerHTML=matches.length?`<ul class="dungeon-list">${matches.map(({g,maps},i)=>{
    const m=maps[0],art=m.archive??m,tag=maps.some(x=>x.marks==='route')?'route':maps.some(x=>x.marks==='markers')?'markers':'plan';
    const size=g.pairedPassage?'Reader · '+m.terrainWalking.length+' 段紅線':maps.length===1?m.label:g.floorViewer?(maps.length===g.maps.length?'5 層 · 3 張原圖':maps.length+' 層'):maps.length+' 張原圖';
    return `<li><a href="#/maps/${m.key}"><img src="${e(art.src)}" alt="" width="${art.width}" height="${art.height}" ${i>=8?'loading="lazy"':''}><span class="dungeon-row-name"><strong>${e(g.name)}</strong><small>${e(size)}</small></span><span class="dungeon-mark" data-mark="${tag}">${archiveMarks[tag]}</span>${icon('chevron')}</a></li>`;
  }).join('')}</ul>`:'<p class="dungeon-empty">沒有符合條件的原圖。請改用地名、別名，或清除篩選條件。</p>';
  const absent=archive.missing.filter(m=>terms.every(q=>normalized(m.name+' '+m.note).includes(q)));
  missing.innerHTML=absent.map(m=>`<li><strong>${e(m.name)}</strong><p>${e(m.note)}</p>${m.sources.map((u,i)=>`<a href="${e(u)}" target="_blank" rel="noopener noreferrer">來源 ${i+1} ${icon('external')}</a>`).join('')}</li>`).join('');
  gaps.hidden=absent.length===0;count.textContent=absent.length+' 項';
  if(terms.length&&absent.length&&matches.length===0)gaps.open=true;
  announcer.textContent=matches.length+' 組原圖，'+absent.length+' 項缺圖記錄';
 }
 input.addEventListener('input',draw);kind.addEventListener('change',draw);draw();
}
function maps(){
 if(route.id==='timecastle'&&window.mountLS2TimeCastle){
  main.innerHTML=crumb([['世界地圖','#/maps'],['時空城']])+head('時空城','對照遊戲時鐘，查地面入口、樓內落點及上樓時段。',`<a class="secondary" href="#/maps">${icon('map')}返回大地圖</a>`)+`<div id="timecastle"></div>`;
  window.mountLS2TimeCastle(main.querySelector('#timecastle'),route.params,params=>{
   currentURL='#/maps/timecastle?'+params;
   history.replaceState(history.state,'',currentURL);
  });
  document.title='時空城地圖與時段攻略｜樂園資料庫';return;
 }
 if(route.id==='archive'&&archive){archiveDirectory();return;}
 const gallery=archiveByKey.get(route.id);
 if(gallery){
  const selected=gallery.maps.find(m=>m.key===route.id);
  main.innerHTML=crumb([['世界地圖','#/maps'],['舊攻略圖','#/maps/archive'],[gallery.name+' · '+selected.label]])+
   head(gallery.name,gallery.note,`<a class="secondary" href="${worldBack()}">${icon('map')}${dungeonOrigin()?'返回大地圖':'返回舊圖目錄'}</a>`)+
   `<div class="atlas-view">${window.atlasTemplate}</div><section class="map-context" id="map-context"></section>`;
  atlasGroup=routeFamily(route.id);
  atlas=window.mountLS2Atlas(main.querySelector('.atlas-view'),route.id,key=>{location.hash=dungeonHref(key);},{records:gallery.maps,gallery});
  mapContext(route.id);return;
 }
 const id=route.id,family=routeFamily(id),isTemple=family==='temple',pool=isTemple?templeRoutes:window.atlasRoutes,selected=pool.find(r=>r.key===id);
 if(!id||id.startsWith('place-')){worldPage(id?.slice(6));return;}
 if(id!=='routes'&&!selected){notFound();return;}
 if(id==='routes'){main.innerHTML=crumb([['世界地圖','#/maps'],['迷宮樓層']])+head('迷宮樓層','直接選樓層，或返回大地圖由入口進入。',`<a class="secondary" href="#/maps">${icon('map')}返回大地圖</a>`)+
 `<div class="maps-grid">${window.atlasRoutes.map((r,i)=>`<a href="#/maps/${r.key}" class="map-preview"><div class="map-thumbnail">${visuals.routeSVG(r)}</div><div class="map-preview-text"><span class="type-label">${i<5?'地下迷宮':'跨島通道'} · ${r.id}.dat</span><h2>${e(r.mapName)} ${icon('arrow')}</h2><div class="preview-coords"><span>${icon('pin')}${e(xy(r.entry))}</span>${icon('arrow')}<span>${r.exit?e(xy(r.exit)):'出口待核'}</span></div></div></a>`).join('')}</div>`+
 (templeRoutes.length?`<section class="coverage-section temple-directory" aria-labelledby="temple-routes"><h2 id="temple-routes">地下神殿 · ${templeRoutes.length} 層</h2>
 <p>從隆特尼亞前往賽雷特。底圖以紅線標出已核對的路段，未確認的路段留白。完整黃線請見攻略原圖。</p>
 <div class="temple-grid">${templeRoutes.map(r=>`<a href="#/maps/${r.key}" class="map-preview"><img src="${e(r.archive.src)}" width="${r.archive.width}" height="${r.archive.height}" alt="" loading="lazy"><span><strong>${e(r.label)}</strong><small>${r.id}.dat</small>${icon('arrow')}</span></a>`).join('')}</div></section>`:'')+
 (atlasHome?`<section class="coverage-section" aria-labelledby="more-routes"><h2 id="more-routes">其他洞穴與樓層</h2>
 <p>${archive?'部分洞穴僅提供可縮放的原圖，尚未確認與底圖對應的步行路線。':'其餘地圖的步行路線尚未確認。'}</p>
 ${archive?`<a class="secondary" href="#/maps/archive">${icon('image')}瀏覽舊攻略圖 · ${archive.groups.reduce((sum,g)=>sum+g.maps.length,0)} 張 ${icon('arrow')}</a>`:''}
 <a class="secondary" href="LifeStorm2-詳細路線候選.md" download>下載待核對路線與來源 ${icon('arrow')}</a></section>`:'')+gaps('map');return;}
 const origin=isTemple?null:dungeonOrigin(),dojoRoute=origin?.id===handbook.entrance.id;
 main.innerHTML=crumb([['世界地圖','#/maps'],...(isTemple?[['迷宮樓層','#/maps/routes']]:origin?[[db.regions[origin.region],worldBack()]]:[]),[selected.mapName]])+head(isTemple?'地下神殿':dojoRoute?'地下迷宮路線':'互動地圖',isTemple?'底圖以紅線標示已核對的路段。完整黃線請見「攻略原圖」。':dojoRoute?'沿紅線前往出口，選取出口可查看下一段。':'沿紅線前往出口。可切換樓層、拖移地圖，或使用 + / − 縮放。',`<a class="secondary" href="${worldBack()}">${icon('map')}${isTemple?'返回樓層列表':'返回大地圖'}</a>`)+(window.LS2World.entrances[origin?.id]?.note?`<p class="world-route-notice">${e(window.LS2World.entrances[origin.id].note)}</p>`:'')+`<div class="atlas-view" ${dojoRoute?'data-dojo-route':''}>${window.atlasTemplate}</div><section class="map-context" id="map-context"></section>`;
 atlasGroup=family;
 atlas=window.mountLS2Atlas(main.querySelector('.atlas-view'),id,key=>{location.hash=dungeonHref(key);},{records:pool,archival:isTemple});mapContext(id);
}
function mapContext(key){
 const temple=templeRoutes.find(r=>r.key===key), pane=document.getElementById('map-context');
 const gallery=archiveByKey.get(key);
 if(gallery){
  const m=gallery.maps.find(r=>r.key===key),origin=dungeonOrigin();
  if(gallery.pairedPassage){
   pane.innerHTML=`<div class="section-head"><h2>地面出入口</h2><a href="#/maps/archive">全部舊攻略圖 →</a></div>
    <p>南口位於東 1273、南 670；北口位於東 1376，南座標相差一格，確切位置未確認。兩處均為地面入口，尚未確認進入通道後的抵達位置。</p>
    <details class="reference-disclosure"><summary>備註：入口座標與原圖</summary><p>風之樂園將北口記為東 1376、南 568；精靈聯盟則記為東 1376、南 569。</p><p><a href="${e(m.page)}" target="_blank" rel="noopener noreferrer">遊戲碼頭原圖 ${icon('external')}</a> ·
    <a href="${e(govan.coordinateSource)}" target="_blank" rel="noopener noreferrer">風之樂園座標 ${icon('external')}</a> ·
    <a href="${e(govan.worldSource)}" target="_blank" rel="noopener noreferrer">精靈聯盟座標 ${icon('external')}</a> ·
    <a href="LifeStorm2-葛樊山脈路線查核.md" download>Reader 配對記錄 ${icon('arrow')}</a></p></details>`;
   main.querySelector('.breadcrumb [aria-current]').textContent=gallery.name;
   document.title=gallery.name+'｜樂園資料庫';return;
  }
  if(gallery.floorViewer){
   pane.innerHTML=`<div class="section-head"><h2>進入條件</h2><a href="#/maps/archive">全部舊攻略圖 →</a></div>
    <p>持有${e(griffin.precondition)}，由葛利尼亞老人地下道（${e(xy(griffin.worldEntrance))}）進入。此處是鬥鷲任務的五層地下道，與初始島通往大陸的海底隧道不同。</p>
    <details class="reference-disclosure"><summary>備註：樓層與出入口來源</summary><p><a href="${e(griffin.originalPage)}" target="_blank" rel="noopener noreferrer">原版樓層圖 ${icon('external')}</a> ·
    <a href="${e(griffin.guide)}" target="_blank" rel="noopener noreferrer">舊攻略出入口座標 ${icon('external')}</a> ·
    <a href="LifeStorm2-鬥鷲門地圖查核.md" download>Reader 配對記錄 ${icon('arrow')}</a></p></details>`;
   main.querySelector('.breadcrumb [aria-current]').textContent='鬥鷲門 · '+m.label;
   document.title='鬥鷲門 · '+m.label+'｜樂園資料庫';return;
  }
  pane.innerHTML=`<div class="section-head"><h2>圖中標記</h2><a href="#/maps/archive">全部舊攻略圖 →</a></div>
   ${gallery.key==='lake'?'<p>B2 威斯塔與索尼爾兩側的原圖均未尋獲。B1 和 B3 的字母只代表圖上標記，目的地和步行路線尚未確認。</p>':''}
   ${origin?`<p><a href="#/maps/place-${e(origin.id)}">查看入口附近地圖 ${icon('arrow')}</a></p>`:''}<details class="reference-disclosure"><summary>備註：原圖與核對記錄</summary><p><a href="${e(m.page)}" target="_blank" rel="noopener noreferrer">查看原圖來源 ${icon('external')}</a>${gallery.source!==m.page?` · <a href="${e(gallery.source)}" target="_blank" rel="noopener noreferrer">舊站同組目錄 ${icon('external')}</a>`:''}
   
   ${gallery.key==='lake'?` · <a href="LifeStorm2-湖洞路線證據.md" download>下載 B2 路線查核 ${icon('arrow')}</a>`:''}</p></details>`;
  main.querySelector('.breadcrumb [aria-current]').textContent=gallery.name+' · '+m.label;
  document.title=gallery.name+' · '+m.label+'｜樂園資料庫';return;
 }
 if(temple){
  pane.innerHTML=`<div class="section-head"><h2>進入條件與路線方向</h2><a href="#/maps/routes">全部地圖 →</a></div><p>由隆特尼亞魔法陣（東 99、南 205）進入，需勇者階級。原圖亦對應賽雷特第 ${11-temple.floor} 層；本圖僅標示往賽雷特的方向，反向通行尚未確認。</p>
  <details class="reference-disclosure"><summary>備註：路線與對位記錄</summary><p><a href="${e(temple.originalPage)}" target="_blank" rel="noopener noreferrer">原版十層圖 ${icon('external')}</a> ·
  <a href="${e(temple.guide)}" target="_blank" rel="noopener noreferrer">文字攻略出入口 ${icon('external')}</a> ·
  <a href="LifeStorm2-地下神殿紅線查核.md" download>紅線對位記錄 ${icon('arrow')}</a></p></details>`;
  const bc=main.querySelector('.breadcrumb [aria-current]');if(bc)bc.textContent=temple.mapName;
  document.title=temple.mapName+'｜樂園資料庫';return;
 }
 const r=db.records.find(r=>r.kind==='map'&&r.map===key);if(!r)return;
 pane.innerHTML=`<div class="section-head"><h2>這段路線的相關資料</h2><a href="#/entry/${r.id}">查看地圖詳情 →</a></div><div class="map-relations">${(r.related??[]).map(relationLink).join('')}</div>`+
 (key==='b3'?`<details class="reference-disclosure"><summary>備註：B3 出口座標</summary><p>此圖標在東 175、南 106；華義早期攻略記為東 174、南 106。確切觸發格尚未確認。</p></details>`:'')+(templeRoutes.length?`<p><a href="#/maps/routes">查看其他地圖：地下神殿十層 ${icon('arrow')}</a></p>`:'');
 const bc=main.querySelector('.breadcrumb [aria-current]');if(bc)bc.textContent=r.title;document.title=r.title+'｜樂園資料庫';
}
function coverage(){
 main.innerHTML=crumb([['收錄進度']])+head('收錄進度與資料來源','條目數不等於完整度。以下分開列出基本欄位、已整理內容，以及仍未完成的部分。')+
 `<p class="important-note">本次整理日期：${db.updated}。這是資料整理日期，並非遊戲版本更新日期；目前不宣稱全站完成百分比。</p><section class="coverage-section"><h2>目前收錄範圍</h2><div class="coverage-grid">${Object.keys(db.types).map(k=>{const n=count(k),b=db.records.filter(r=>r.kind===k&&r.depth==='basic').length;return `<article class="coverage-card"><div class="section-head"><h3>${db.types[k].label}</h3><span>${n} 筆</span></div><p>已整理內容 ${n-b} 筆 · 基本欄位 ${b} 筆</p><p>${e(db.gaps[k])}</p><a href="#/${kindPage(k)}">查閱此分類 →</a></article>`;}).join('')}</div></section>`+
 (atlasHome?`<section class="coverage-section"><h2>舊站與論壇巡查</h2><p>分頁清單、記錄差異及待核實線索均可下載。收錄連結不代表頁內所有資料均已確認。</p><ul class="gap-list"><li><a href="#type=gem&amp;entry=life-gem">開啟魔石圖鑑</a></li><li><a href="LifeStorm2-魔石資料.md" download>下載魔石資料 Markdown</a></li><li><a href="#type=recipe">開啟魔法配方</a> · <a href="LifeStorm2-魔法合成配方.md" download>下載配方 Markdown</a></li><li><a href="LifeStorm2-詳細路線候選.md" download>下載詳細路線候選</a></li><li><a href="LifeStorm2-任務攻略查核.md" download>下載任務攻略查核</a></li><li><a href="LifeStorm2-舊站巡查.md" download>下載舊站巡查筆記</a></li><li><a href="research/legacy-source-index-2026-11-16.json" download>下載來源網址與狀態索引（JSON）</a></li></ul></section>`:'')+
 `<section class="coverage-section"><h2>本次逐表整理</h2><p class="subtle">每一行數目只以該張來源表為範圍。跨表重複與別名會合併，因此不直接相加成全站總數。</p><div class="coverage-tables">${db.coverage.map(r=>`<article><h3>${sourceLink(r.id)}</h3><p><strong>來源表 ${r.rows} 行 → ${r.ids.length} 個對應條目</strong></p><p>已整理：${e(r.fields)}</p><p class="subtle">待補：${e(r.gap)}</p>${r.unlocated?.length?`<p class="subtle">沒有主座標，暫不建立落點：${e(r.unlocated.map(x=>x.title).join('、'))}。</p>`:''}</article>`).join('')}</div></section>`+
 `<section class="coverage-section"><h2>圖片收錄</h2><p>${db.records.filter(r=>r.art).length} 筆條目已配對原站圖片，共 ${window.LS2Media.uniqueImages} 個原圖檔；來源部分外觀共用，沒有原圖的項目以分類圖示表示。圖片尚未作遊戲內逐件驗證，版權屬原權利人所有。</p><p>未找到配圖：${e(window.LS2Media.missing.map(m=>m.title).join('、'))}。任務道具與怪物等尚未找到可確認的原圖，沒有使用別件物品或 AI 想像圖代替。</p></section><section class="coverage-section"><h2>地圖尚欠的部分</h2><ul class="gap-list"><li><strong>冒險道場室內</strong>：入口已對照，但室內地圖編號和房間仍未確認。</li><li><strong>B1 東側</strong>：四段舊紅線可查看，實際出口觸發格仍待核。</li><li><strong>海底隧道</strong>：備份中段有缺格；路線來自舊圖，不能當成已驗證的可行走網格。</li><li><strong>其餘大陸迷宮與世界地圖</strong>：座標不代表已製成互動地圖，仍需配對資料、入口與版本。</li></ul></section>`+
 `<section class="coverage-section"><h2>全部資料來源</h2><div class="source-list">${Object.entries(db.sources).map(([id,s])=>`<div>${sourceLink(id)}<p>${e(s.note)}</p></div>`).join('')}</div><p class="subtle">保留來源連結與舊版差異。引用資料、原圖及遊戲素材之權利屬各原權利人所有。</p></section>`;
}
function notFound(){main.innerHTML=head('找不到此頁面','連結可能已更改，或條目仍未收錄。')+'<a class="primary" href="#/home">返回首頁</a>';}
function render(){
 route=readRoute();const mapUpdate=activePath==='maps-detail'&&route.page==='maps'&&route.id&&atlasGroup&&atlasGroup===routeFamily(route.id)&&main.querySelector('.page-head a')?.getAttribute('href')===worldBack();
 if(mapUpdate){atlas.go(route.id);mapContext(route.id);return;}
 atlas?.destroy();atlas=null;atlasGroup='';world?.destroy();world=null;mentorPlanner?.destroy();mentorPlanner=null;
 const starTool=route.page==='tools'&&route.id==='star-planner'&&window.LS2StarPlan;
 let selected=starTool?'quests':route.page;if(route.page==='entry')selected=kindPage(lookup.get(route.id)?.kind);
 const section=selected==='maps'?'maps':atlasHome&&selected==='quests'?'quests':'home';
 for(const a of nav.querySelectorAll('a[data-page]')){
  const key=a.dataset.page;
  if(key===(atlasHome?section:selected))a.setAttribute('aria-current','page');
  else if(!Object.hasOwn(pages,selected)&&key===section)a.setAttribute('aria-current','true');
  else a.removeAttribute('aria-current');
  a.toggleAttribute('data-section-active',key===section);
 }
 if(atlasHome){
  const catalogue=window.LS2AtlasCatalogue?.isRoute(location.hash)??route.page==='home';
  atlasHome.hidden=!catalogue;main.hidden=catalogue;
  if(catalogue){
   main.replaceChildren();
   activePath='home';
   const label=atlasHome.querySelector('h1').textContent;
   document.title=label+'｜樂園資料庫';
   document.getElementById('live').textContent=label;
   return;
  }
 }
 document.body.classList.toggle('on-catalogue-home',route.page==='home');
 if(route.page!=='home'&&headerSearch&&!headerSearch.contains(globalSearch))headerSearch.append(globalSearch);
 document.title=(pages[route.page]?.[0]??'查閱資料')+'｜樂園資料庫';
 if(starTool){
  const param=route.params.get('stage'),stage=['0','1','2'].includes(param)?Number(param):0;
  const trail=[['任務攻略','#/quests']];
  if(['0','1','2'].includes(param))trail.push([['一轉任務','二轉任務','三轉任務'][stage],'#/entry/'+['quest-adventurer','quest-explorer','quest-hero'][stage]]);
  main.innerHTML=crumb([...trail,['轉職等級計算機']])+starTool.panel(stage);
  starTool.sync(main.querySelector('.star-plan form'));document.title='轉職等級計算機｜樂園資料庫';
 }else if(route.page==='changelog'&&window.LS2Changelog){
  main.innerHTML=crumb([['網站更新紀錄']])+head('網站更新紀錄','按日期查閱已上線的功能與資料更新。')+window.LS2Changelog.render();
  main.querySelector('h1').id='changelog-title';
  document.title='網站更新紀錄｜樂園資料庫';
 }else if(route.page==='home')home();else if(route.page==='entry')detail(route.id);else if(route.page==='maps')maps();else if(route.page==='coverage')coverage();else if(route.page==='search'||pages[route.page])listPage(route.page);else notFound();
 activePath=atlas?'maps-detail':route.page;document.getElementById('live').textContent=main.querySelector('h1')?.textContent??'';
}
const headerSearch=document.getElementById('header-search-slot'), globalSearch=document.getElementById('global-search'), query=document.getElementById('global-q'), quickPanel=document.getElementById('quick-search'), quickStatus=document.getElementById('quick-search-status');
function hideQuick(){if(quickPanel){quickPanel.hidden=true;quickStatus.textContent='';}}
function searchPreview(){
 const q=query.value.trim().slice(0,160);
 if(!q){hideQuick();return;}
 const results=filterRecords(null,new URLSearchParams({q}));
 // A complete item quick look takes priority over noisier part-name matches.
 const lead=results[0];
 const full=href('search',{q});
 const rows=(lead?.id===quickItem.id?results.slice(1,3):results.slice(0,4)).map(r=>`<a class="quick-row" href="#/entry/${r.id}">${visuals.thumbnail(r)}<span><strong>${e(r.title)}</strong><small>${e(db.types[r.kind].label)}${r.xy?' · '+e(xy(r.xy)):r.equipment?.stats?' · '+e(r.equipment.stats):r.mapId?' · '+r.mapId+'.dat':''}</small></span>${icon('arrow')}</a>`).join('');
 quickPanel.innerHTML=(lead?.id===quickItem.id?`<div class="quick-feature"><a class="quick-item" href="#/entry/${e(lead.id)}" aria-label="查看${e(lead.title)}完整條目">${visuals.thumbnail(lead)}<span><strong>${e(lead.title)}</strong><span class="quick-values"><b>${e(quickItem.attack)}</b><span>${e(quickItem.price)}</span></span></span>${icon('arrow')}</a><p>${e(quickItem.vendorNote)}</p><a class="quick-target" href="${vendorHref()}">${icon('pin')}地圖定位：${e(quickItem.vendorName)}</a></div>`:'')+rows+(lead?`<a class="quick-all" href="${full}">查看全部結果 <span>${results.length} 項 ${icon('arrow')}</span></a>`:'<p class="quick-empty">找不到相符條目，請嘗試別名、地圖編號或座標。</p>');
 quickPanel.hidden=false;
 quickStatus.textContent=lead?.id===quickItem.id?`${lead.title}，${quickItem.attack}，${quickItem.price}。${quickItem.vendorNote}`:lead?`${results.length} 項結果`:'沒有符合條件的資料';
}
if(globalSearch){
 globalSearch.addEventListener('submit',event=>{event.preventDefault();const q=query.value.trim().slice(0,160);hideQuick();location.hash=href('search',q?{q}:{});});
 query.addEventListener('input',event=>{if(!event.isComposing)searchPreview();});
 query.addEventListener('compositionend',searchPreview);
 query.addEventListener('focus',searchPreview);
 query.addEventListener('click',()=>{if(quickPanel.hidden)searchPreview();});
 globalSearch.addEventListener('focusout',event=>{if(event.relatedTarget&&!globalSearch.contains(event.relatedTarget))hideQuick();});
 document.addEventListener('pointerdown',event=>{if(!globalSearch.contains(event.target))hideQuick();});
 globalSearch.addEventListener('keydown',event=>{
 if(event.isComposing)return;
 if(event.key==='Escape'&&!quickPanel.hidden){event.preventDefault();event.stopPropagation();query.focus();hideQuick();return;}
 if(!['ArrowDown','ArrowUp'].includes(event.key))return;
 if(quickPanel.hidden&&event.target===query)searchPreview();
 if(quickPanel.hidden)return;
 const links=[...quickPanel.querySelectorAll('a')];if(!links.length)return;
 const current=links.indexOf(event.target),index=event.key==='ArrowDown'?Math.min(current+1,links.length-1):current-1;
 event.preventDefault();(links[index]??query).focus();
 });
}
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();const target=atlasHome&&!atlasHome.hidden?atlasHome.querySelector('h1'):main;target.focus();target.scrollIntoView({block:'start'});});
const menu=document.getElementById('menu-toggle'), directory=document.getElementById('site-directory');
function toggleDirectory(expanded){if(menu&&directory){menu.setAttribute('aria-expanded',String(expanded));directory.hidden=!expanded;}}
menu?.addEventListener('click',()=>toggleDirectory(directory.hidden));
document.addEventListener('pointerdown',event=>{if(directory&&!directory.hidden&&!event.target.closest('.nav-directory'))toggleDirectory(false);});
document.addEventListener('keydown',event=>{if(query&&((event.key==='/'&&!event.target.matches('input,textarea,select'))||((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'))){event.preventDefault();query.focus();}if(event.key==='Escape'&&directory&&!directory.hidden){toggleDirectory(false);if(nav.contains(event.target))menu.focus();}});
window.addEventListener('scroll',()=>{if(!ignoreScroll)scrollPositions.set(currentURL,window.scrollY);},{passive:true});
window.addEventListener('hashchange',()=>{
 const old=activePath;hideQuick();render();currentURL=location.hash;toggleDirectory(false);
 if((old==='maps-detail'&&activePath==='maps-detail')||(atlasHome&&old==='home'&&activePath==='home'))return;
 ignoreScroll=true;window.scrollTo(0,scrollPositions.get(currentURL)??0);
 const restored=old==='maps-detail'&&activePath==='maps'&&main.querySelector('.world-inspector:not([hidden]) h2');
 const heading=atlasHome&&activePath==='home'?atlasHome.querySelector('h1'):main.querySelector('h1');
 (restored||heading)?.focus({preventScroll:true});requestAnimationFrame(()=>{ignoreScroll=false;});
});
render();
})();
