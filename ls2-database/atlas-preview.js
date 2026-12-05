'use strict';
(() => {
 const { LS2: db, LS2Media: media, LS2Handbook: handbook, LS2WorldData: world, LS2Recipes: recipes, LS2EquipmentFilters: ef, LS2Resistance: res } = window;
 const entries = new Map(db.records.map(r => [r.id, r]));
 const sections=document.getElementById('atlas-sections');
 document.addEventListener('click',e=>{if(sections.open&&(!sections.contains(e.target)||e.target.closest('a')))sections.open=false;});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sections.open){sections.open=false;sections.querySelector('summary').focus();}});
 window.addEventListener('hashchange',()=>{sections.open=false;});
 const types = {all:'搜尋圖鑑', item:'裝備與道具', gem:'魔石', recipe:'魔法配方', quest:'任務攻略', place:'地點', map:'路線', monster:'怪物與掉寶', system:'遊戲系統'};
 const slugs = {item:'equipment',gem:'magic-stones',recipe:'spells',quest:'quests',place:'places',map:'routes',monster:'monsters',system:'systems'};
 const bySlug=new Map(Object.entries(slugs).map(([type,slug])=>[slug,type]));
 const icons = {item:'sword',gem:'gem',recipe:'wand',quest:'flag',place:'pin',map:'map',monster:'target',system:'book'};
 types.skill='角色技能';slugs.skill='skills';bySlug.set('skills','skill');icons.skill='book';
 const categoryOf = r => r.skill?'skill':r.stone?'gem':r.recipe?'recipe':r.kind;
 const glyphFor=r=>r.tag==='任務道具'?'flag':icons[categoryOf(r)];
 const palette = {'白色':'white','黃色':'gold','紫色':'purple','藍色':'blue'};
 const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
 const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
 const coord = point => point?.join(', ') ?? '待核';
 const home = document.querySelector('#atlas-home'), browseTitle = document.querySelector('#browse-title');
 const q = document.querySelector('#finder-input'), tiles = document.querySelector('#records');
 const clearing = document.querySelector('.clear'), counter = document.querySelector('.result-count'), inspector = document.querySelector('#inspector'), paging = document.querySelector('#paging');
 const materialFilter = document.querySelector('#recipe-filter');
 const equipmentFilter=document.querySelector('#equipment-filters');
 const library=home.querySelector('.catalogue-library'), layout=library.querySelector('.layout'), browse=layout.querySelector('.browse');
 const indexHead=browse.querySelector('.spell-index-head'), indexTitle=indexHead.querySelector('h3'), jumpIndex=document.querySelector('#jump-spell-index');
 const directory=document.querySelector('#catalogue-directory'),switcher=library.querySelector('.category-switch');
 const crumb=document.querySelector('#catalogue-crumb'),title=document.querySelector('#catalogue-title');
 const suggest=document.querySelector('#directory-suggestions'),suggestStatus=document.querySelector('#directory-status'),finderStack=q.closest('.finder-stack');
 const featuredNames = ['長劍','LIFE 魔石','木杖','小太刀','水晶之劍','竹槍','巴爾巴洛劍','松葉杖','狩獵用刀','彈弓','短劍','檻之杖'];
 const featured = featuredNames.map(name=>db.records.find(r=>r.title===name&&r.kind==='item')?.id).filter(Boolean);
 const positions = new Map(featured.map((id,i)=>[id,i]));
 const rows = [...db.records].sort((a,b)=>(positions.get(a.id)??Infinity)===(positions.get(b.id)??Infinity)?0:(positions.get(a.id)??Infinity)-(positions.get(b.id)??Infinity));
 const index = rows.map(r=>({
  r,
  title:normalize(r.title),
  aliases:(r.aliases??[]).map(normalize),
  body:normalize([r.title,...(r.aliases??[]),r.tag,r.summary,db.regions[r.region],r.area,r.mapId,r.equipment?.stats,...res.terms(r),...(r.acquisition?.methods??[]).map(m=>m.text),...(r.acquisition?.notes??[]).flat(),...(r.facts??[]).flat(),...(r.mentors??[]).flat(),...(r.steps??[])].join(' ')),
  points:[r.xy,r.entrance,r.exit,...(r.stone?.coordinates??[]),...(r.variants??[]).map(o=>o.xy)].filter(Boolean)
 }));
 const pageSize = () => state.type==='skill'?19:state.type==='gem'?15:12;
 const catalogueSlug=hash=>hash.startsWith('#/catalogue/')?hash.slice(12).split('?')[0]:'';
 const catalogueRoute = hash => hash===''||hash==='#/home'||hash.startsWith('#/home?')||/^#(?:type|entry|q|page|stone)=/.test(hash)||catalogueSlug(hash)==='search'||bySlug.has(catalogueSlug(hash));
 const bagCodes=Object.keys(recipes.byStone),bagPanel=document.querySelector('#stone-bag'),bagOptions=document.querySelector('#bag-options');
 function parseBag(raw){
  const bag={};for(const part of (raw||'').split(',')){const [code,n]=part.split(':');if(bagCodes.includes(code)&&/^[1-9]\d?$/.test(n))bag[code]=Number(n);}return bag;
 }
 function packBag(bag={}){return bagCodes.filter(k=>bag[k]).map(k=>k+':'+bag[k]).join(',');}
 function enough(gems,bag){const used={};return gems.every(g=>{const k=g.toLowerCase();used[k]=(used[k]||0)+1;return used[k]<=(bag[k]||0);});}
 function syncBag(){
  bagPanel.hidden=state.type!=='recipe';if(bagPanel.hidden){bagPanel.open=false;return;}
  if(!bagOptions.childElementCount)bagOptions.innerHTML=bagCodes.map(code=>`<div class="bag-stone"><label><input type="checkbox" data-bag-check="${code}">${pictogram(artFor(entries.get(code+'-gem')),'gem','bag-icon')}<span>${code.toUpperCase()}</span></label><input type="number" min="1" max="99" step="1" inputmode="numeric" aria-label="${code.toUpperCase()} 持有數量" data-bag-qty="${code}"></div>`).join('');
  const bag=state.bag||{},total=Object.values(bag).reduce((a,b)=>a+b,0);
  for(const code of bagCodes){const c=bagOptions.querySelector('[data-bag-check="'+code+'"]'),n=bagOptions.querySelector('[data-bag-qty="'+code+'"]');c.checked=!!bag[code];n.disabled=!c.checked;n.value=bag[code]||1;}
  document.querySelector('#bag-summary').textContent=total?Object.keys(bag).length+' 種 · '+total+' 顆':'按材料篩選';
  document.querySelector('#bag-clear').disabled=!total;
 }
 function changeBag(bag){state={...state,bag,page:1,id:null};render('push');}
 bagOptions.addEventListener('change',event=>{
  const el=event.target,k=el.dataset.bagCheck||el.dataset.bagQty;if(!k)return;
  const bag={...state.bag};if(el.dataset.bagCheck){if(el.checked)bag[k]=1;else delete bag[k];}else bag[k]=Math.max(1,Math.min(99,Math.floor(Number(el.value)||1)));
  changeBag(bag);
 });
 document.querySelector('#bag-clear').addEventListener('click',()=>{changeBag({});bagOptions.querySelector('input').focus();});
 function browseHref({type='all',q='',stone=null,bag={},page=1,entry=null,filter=null}={}){
  const p=new URLSearchParams();
  if(q)p.set('q',q);
  if(type==='recipe'&&stone)p.set('stone',stone);
  if(type==='recipe'&&packBag(bag))p.set('bag',packBag(bag));
  if(type==='item'&&filter)for(const key of ef.keys)if(filter[key])p.set(key,filter[key]);
  if(page>1)p.set('page',page);
  if(entry)p.set('entry',entry);
  return '#/catalogue/'+(slugs[type]??'search')+(p.size?'?'+p:'');
 }
 let state = read();
 function read(hash=location.hash){
  const canonical=hash.startsWith('#/catalogue/'),legacy=!hash.startsWith('#/'), queryString=canonical?hash.split('?').slice(1).join('?'):legacy?hash.slice(1):'';
  const p=new URLSearchParams(queryString),id=p.get('entry'), query=(p.get('q')??'').trim().slice(0,100);
  const rawType=canonical?bySlug.get(catalogueSlug(hash)):p.get('type');
  const type=Object.hasOwn(slugs,rawType)?rawType:legacy&&!query&&entries.has(id)?categoryOf(entries.get(id)):'all';
  const rawStone=(p.get('stone')??'').toLowerCase(),view=canonical||query||id||type!=='all'?(type==='all'?'search':'category'):'home';
  return {view,query,type,bag:type==='recipe'?parseBag(p.get('bag')):{},stone:type==='recipe'&&Object.hasOwn(recipes.byStone,rawStone)?rawStone:null,filter:ef.read(p),page:Math.max(1,Math.floor(Number(p.get('page'))||1)),id:entries.has(id)?id:null};
 }
 const stateHref=(current=state,entry=current.id)=>current.view==='home'?'#/home':browseHref({type:current.type,q:current.query,stone:current.stone,bag:current.bag,filter:current.filter,page:current.page,entry});
 function commit(method){
  const hash=stateHref();
  if(hash!==location.hash)history[method+'State'](method==='replace'?history.state:null,'',hash);
 }
 function matches(mode=state){
  if(mode.view==='search'&&!mode.query)return entries.has(mode.id)?[entries.get(mode.id)]:[];
  const raw=mode.query.normalize('NFKC').trim(), keyword=normalize(raw);
  const xy=raw.match(/^\s*\(?\s*(\d{1,4})\s*[,，、/ ]\s*(\d{1,4})\s*\)?$/u);
  const stone=mode.type==='recipe'?mode.stone?.toUpperCase():null;
  const finish=list=>mode.type==='item'?ef.order(list,mode.filter.sort):list;
  const bag=mode.type==='recipe'&&packBag(mode.bag)?mode.bag:null;
  const pool=index.filter(o=>(mode.type==='all'||categoryOf(o.r)===mode.type||(mode.type==='system'&&o.r.id==='clairvoyance'))&&(!stone||o.r.recipe?.stones.includes(stone))&&(!bag||o.r.recipe.variants.some(v=>(!stone||v.gems.includes(stone))&&enough(v.gems,bag)))&&(mode.type!=='item'||ef.allows(o.r,mode.filter)));
  if(xy)return finish(pool.filter(o=>o.points.some(pair=>pair[0]===+xy[1]&&pair[1]===+xy[2])).map(o=>o.r));
  if(!keyword)return finish(pool.map(o=>o.r));
  const score=o=>o.title===keyword?100:o.aliases.includes(keyword)?96:o.title.startsWith(keyword)?88:o.title.includes(keyword)?82:o.aliases.some(a=>a.includes(keyword))?74:String(o.r.mapId)===keyword?68:o.body.includes(keyword)?24:0;
  return finish(pool.map(o=>({r:o.r,score:score(o)})).filter(o=>o.score).sort((a,b)=>b.score-a.score).map(o=>o.r));
 }
 function artFor(r){
  if(r.skill)return {kind:'sprite',src:'assets/mentor-atlas/'+r.skill.pic+'.gif'};
  const art=media.entries[r.equipment?.id??r.id];
  if(art)return {...art,kind:'sprite'};
  const place=world.places[r.id];
  if(place?.hasGroundAtCoordinate)return {kind:'terrain',src:'assets/world-previews/'+r.id+'.webp',width:240,height:180};
  if(r.kind==='map'&&r.mapId)return {kind:'terrain',src:'../interactive-map/tiles/'+r.mapId+'.webp'};
  return null;
 }
 function picture(art,alt=''){
  if(!art)return '';
  const size=art.width&&art.height?`width="${art.width}" height="${art.height}"`:'';
  return `<img src="${esc(art.src)}" ${size} alt="${esc(alt)}" draggable="false">`;
 }
 const itemLabel=r=>r.equipment?.family?(r.armor?'防具 · ':'武器 · ')+r.equipment.family:r.tag??types[r.kind];
 const statText=r=>r.loot?.map(id=>entries.get(id)?.title).join('、')??r.stone?.aspect??(r.id===handbook.item.id?handbook.item.attack:r.equipment?.stats&&r.equipment.stats!=='無'?r.equipment.stats:r.xy?'XY '+coord(r.xy):r.mapId?r.mapId+'.dat':'');
 const tier=r=>r.equipment?.tier?`<span class="tier" data-tier="${palette[r.equipment.tier]??''}">${esc(r.equipment.tier)}</span>`:'';
 function spellArt(r){
  const num=r.recipe?.number, def=num&&window.LS2SpellArt?.entries[num];
  return def?{src:'assets/original/spells/'+num+'.gif',width:def[0],height:def[1],page:def[4],url:def[5]}:null;
 }
 function pictogram(art,fallback,cls=''){
  return `<span aria-hidden="true" class="atlas-pictogram ${cls}${art?' has-image':''}">${picture(art)}<span class="pictogram-fallback">${icon(fallback)}</span></span>`;
 }
 function tile(r,active,compact){
  const image=artFor(r), note=statText(r), href=stateHref(state,r.id);
  if(r.recipe||compact){
   const alternate=r.recipe?.variants.length>1;
   const condition=alternate&&state.stone&&!r.recipe.variants.every(v=>v.gems.includes(state.stone.toUpperCase()))?'只有部分配方使用此魔石':'配方尚有分歧';
   return `<a class="record spell-index-row${r.recipe?' recipe-card':''}${active?' selected':''}" href="${esc(href)}" data-entry="${esc(r.id)}" ${active?'aria-current="true"':''}>
    ${pictogram(r.recipe?spellArt(r):image,glyphFor(r),'index-icon')}
    <strong>${esc(r.title)}</strong>
    ${alternate?`<span class="spell-index-alert" title="${esc(condition)}">${icon('alert')}<span class="sr">，${esc(condition)}</span></span>`:''}
    ${icon('chevron')}</a>`;
  }
  return `<a class="record${active?' selected':''}" href="${esc(href)}" data-entry="${esc(r.id)}" ${active?'aria-current="true"':''}>
   <span class="record-art ${image?.kind??'symbolic'}">${picture(image)}<span class="visual-fallback">${icon(glyphFor(r))}</span>${tier(r)}</span>
   <span class="record-info"><strong>${esc(r.title)}</strong><span class="record-caption"><span>${esc(itemLabel(r))}</span>${note?`<span>${esc(note)}</span>`:''}</span></span>
   ${icon('chevron')}</a>`;
 }
 function equipmentTable(records){
  const field=(value,cls)=>`<td class="${cls}">${value}</td>`;
  return `<table class="equipment-table" aria-labelledby="browse-title">
   <thead><tr><th scope="col">名稱</th><th scope="col">能力</th><th scope="col">原表價格</th></tr></thead>
   <tbody>${records.map(r=>{
    const active=r.id===state.id, href=stateHref(state,r.id), eq=r.equipment;
    const price=ef.fields(r).price==='not-for-sale'?'非賣品':eq?.price??'—';
    const ability=(eq?.stats==='無し'?'無':eq?.stats??'—').split(/(\b[A-Z]{2,5}\s*[+-]\s*\d+\b)/u)
     .map((part,i)=>i%2?`<span class="stat-token">${esc(part)}</span>`:esc(part)).join('');
    const effects=res.forItem(r);
    const badges=effects.length?`<ul class="resistance-list" aria-label="魔法抗性">${effects.map(effect=>`<li data-element="${esc(effect.type)}"${effect.percent!==null?' class="is-measured"':''}>${esc(res.compact(effect))}</li>`).join('')}</ul>`:'';
    return `<tr${active?' class="is-selected"':''}>
     <th scope="row"><a class="equipment-link record${active?' selected':''}" href="${esc(href)}" data-entry="${esc(r.id)}" ${active?'aria-current="true"':''}>
       ${pictogram(artFor(r),glyphFor(r),'table-icon')}<span class="table-name" data-name-tier="${palette[eq?.tier]??'none'}"><strong>${esc(r.title)}</strong><small>${esc(itemLabel(r))}${eq?.tier?' · '+esc(eq.tier):''}</small></span>
     </a></th>
     ${field(ability+badges,'table-stat')}
     ${field(esc(price),'table-price')}
    </tr>`;
   }).join('')}</tbody>
  </table>`;
 }
 function jump(r){
  if(r.id===handbook.item.id){const x=handbook.item;return {label:'地圖定位：'+x.vendorName,url:'#/maps?region='+x.vendorRegion+'&focus='+x.vendorId};}
  if(r.id===handbook.entrance.id){return {label:'查看 B1 西側路線',url:'#/maps/'+handbook.entrance.routeKey+'?from='+r.region+'&place='+r.id};}
  if(r.map)return {label:'查看互動路線',url:'#/maps/'+r.map};
  if(world.places[r.id])return {label:'查看地面局部圖',url:'#/maps/place-'+r.id};
  return null;
 }
 function attribution(ids){
  return ids.map(id=>db.sources[id]).filter(Boolean).map(s=>`<a href="${esc(s.url)}" title="${esc(s.name)}" target="_blank" rel="noopener noreferrer">${esc(s.short??s.name.split('｜')[0])}</a>`).join('<span aria-hidden="true"> · </span>');
 }
 function gemFinder(records){
  return `<ul class="gem-finder" aria-labelledby="browse-title">${records.map(r=>`<li>
   <a class="record gem-finder-row${r.id===state.id?' selected':''}" data-entry="${esc(r.id)}" href="${esc(stateHref(state,r.id))}" ${r.id===state.id?'aria-current="true"':''}>
    <span class="gem-finder-name">${pictogram(artFor(r),'gem','gem-finder-sprite')}<span><strong>${esc(r.title)}</strong><small>${esc(r.stone.aspect)}</small></span></span>
    <dl>${r.stone.methods.map(m=>`<div><dt>${esc(m.label)}</dt><dd>${esc(m.text)}</dd></div>`).join('')}</dl>
    ${icon('chevron')}
   </a></li>`).join('')}</ul>`;
 }
 function stoneDetails(stone){
  const fmt=new Intl.NumberFormat('en-US');
  const maps=stone.maps.flatMap(m=>m.route?[{...m,url:'#/maps/'+m.route}]:
   world.places[m.place]?.hasGroundAtCoordinate?[{...m,url:'#/maps/place-'+m.place}]:[]);
  const methodLink=m=>{
   const target=entries.get(m.record);
   if(!target)return '';
   const href=browseHref({type:categoryOf(target),entry:target.id});
   return ` <a class="stone-method-link" data-catalogue-jump href="${esc(href)}">${esc(m.action)} ${icon('arrow')}</a>`;
  };
  return `<section class="stone-section" aria-label="取得方法">
    <h3>取得方法</h3>
    <dl class="stone-methods">${stone.methods.map(m=>`<div><dt>${esc(m.label)}</dt><dd>${esc(m.text)}${methodLink(m)}</dd></div>`).join('')}</dl>
    ${maps.length?`<ul class="stone-map-links">${maps.map(map=>`<li><a class="stone-map" href="${esc(map.url)}">${icon('map')}${esc(map.label)}${icon('arrow')}</a></li>`).join('')}</ul>`:''}
   </section>
   <details class="stone-prices" open>
    <summary>舊價記錄</summary>
    <dl>${stone.prices.map(p=>`<div><dt>${esc(p.label)}</dt><dd><strong>${fmt.format(p.value)} G</strong></dd></div>`).join('')}</dl>
    ${stone.prices.some(p=>p.value===0)?'<p>0 G 為表列值，不代表可免費購買。</p>':''}
   </details>`;
 }
 function stoneNotes(s){
  return `<details class="stone-notes"><summary>備註：取得條件與價格來源</summary>${s.note?`<p>${esc(s.note)}</p>`:''}<dl>${s.methods.map(m=>`<div><dt>${esc(m.label)}</dt><dd>${m.note?esc(m.note):attribution(m.refs)}</dd></div>`).join('')}${s.prices.map(p=>`<div><dt>${esc(p.label)}</dt><dd>${esc(p.detail)} ${attribution(p.refs)}</dd></div>`).join('')}</dl></details>`;
 }
 function gemRecipes(r){
  const code=r.id.replace(/-gem$/,'');
  const list=recipes.byStone[code]??[];
  if(!list.length)return '<section class="gem-recipes"><h3>可合成魔法</h3><p>目前沒有已確認使用 FORCE 的魔法配方；此魔石用於特定召喚卡。</p></section>';
  const all=browseHref({type:'recipe',stone:code});
  const leads=list.toSorted((a,b)=>Number(b.recipe.variants.length>1)-Number(a.recipe.variants.length>1)).slice(0,2);
  return `<section class="gem-recipes"><h3>可合成魔法 <span>${list.length} 招</span></h3>
   <ul>${leads.map(x=>`<li><a data-catalogue-jump href="${esc(browseHref({type:'recipe',stone:code,entry:x.id}))}">${pictogram(spellArt(x),'wand','index-icon')}${esc(x.title)}${x.recipe.variants.some(v=>!v.gems.includes(code.toUpperCase()))?'<small>部分來源</small>':''}<span class="gem-recipe-arrow">${icon('chevron')}</span></a></li>`).join('')}</ul>
   <a class="stone-map" data-catalogue-jump href="${esc(all)}">查看所有使用 ${esc(code.toUpperCase())} 的配方 ${icon('arrow')}</a>
  </section>`;
 }
 function sharedComposition(x){
  // 0402 omits the LIFE slot in one reading, not the METAL slot at the end.
  const readings=x.variants.map(v=>x.number==='0402'&&v.gems.length===3?[v.gems[0],null,...v.gems.slice(1)]:v.gems);
  const gems=Array.from({length:Math.max(...readings.map(row=>row.length))},(_,n)=>readings.every(row=>row[n]===readings[0][n])?readings[0][n]:null);
  return composition({gems,observations:[],quantity:[...new Set(x.variants.map(v=>v.gems.length))].sort().join(' 或 ')},0,false,false);
 }
 function composition(v,i,hasConflict,mpDiff){
  const counts=new Map();
  for(const code of v.gems)if(code)counts.set(code,(counts.get(code)??0)+1);
  const repeated=[...counts].filter(([,n])=>n>1);
  const sources=v.observations.map(o=>o.source);
  const sourceNames=sources.map(key=>db.sources[key].name.split('｜')[0]).join(' · ');
  return `<section class="recipe-formula" aria-label="${hasConflict?'舊表寫法 '+(i+1):'魔石用量與次序'}">
   <h3><span>${hasConflict?'寫法 '+String.fromCharCode(65+i):'魔石次序'}</span><b>${icon('gem')}${v.quantity??v.gems.length} 粒</b></h3>
   <p class="recipe-counts sr">${Array.from(counts,([code,n])=>esc(code)+' × '+n).join('　·　')}</p>
   <ol class="recipe-sequence" role="list" aria-label="原表左至右次序">${v.gems.map((code,n)=>{
    if(!code)return `<li><span aria-label="第 ${n+1} 格未確認" title="第 ${n+1} 格未確認">${icon('alert')} 未確認</span>${n<v.gems.length-1?`<span class="slot-connector">${icon('chevron')}</span>`:''}</li>`;
    const id=code.toLowerCase()+'-gem', href=browseHref({type:'gem',entry:id});
    return `<li><a href="${esc(href)}" data-catalogue-jump data-gem="${esc(code)}" aria-label="第 ${n+1} 格：${esc(code)} 魔石">
     <span class="gem-slot-number" aria-hidden="true">${n+1}</span>${pictogram(artFor(entries.get(id)),'gem','ingredient-icon')}<span class="gem-slot-fallback" aria-hidden="true">${esc(code)}</span><span class="gem-slot-hint" aria-hidden="true">${esc(code)}</span>
    </a>${n<v.gems.length-1?`<span class="slot-connector">${icon('chevron')}</span>`:''}</li>`;
   }).join('')}</ol>
   <div class="recipe-formula-foot">
    ${repeated.length?`<div class="recipe-tally" aria-hidden="true">${repeated.map(([code,n])=>`<span>${pictogram(artFor(entries.get(code.toLowerCase()+'-gem')),'gem','tally-icon')} × ${n}</span>`).join('')}</div>`:''}
    ${sources.length?`<details class="recipe-sources">
     <summary>${icon('book')}<span>${hasConflict?esc(sourceNames):'來源 · '+sources.length}</span>${icon('chevron')}</summary>
     <p class="stone-cite">${attribution(sources)}</p>
    </details>`:''}
   </div>
   ${mpDiff?`<p class="recipe-mp-diff">${icon('bolt')} ${[...new Set(v.observations.map(o=>o.mp))].map(mp=>mp+' MP（'+v.observations.filter(o=>o.mp===mp).map(o=>esc(db.sources[o.source].name.split('｜')[0])).join('、')+'）').join('／')}</p>`:''}
  </section>`;
 }
 function recipeSheet(r){
  const x=r.recipe, pair=x.orderPair?entries.get('recipe-'+x.orderPair):null;
  const one=x.variants.every(v=>v.gems.length===1);
  const orderText=one?'只有一個欄位，沒有先後之分。單顆魔石的登錄方法未確認。':x.order==='identical'?'所有欄位均使用相同魔石，無須區分先後。':pair?'前兩格對調會組成另一項法術。':'請按圖示由左至右放入魔石。能否調換位置未確認。';
  const labels=x.variants.flatMap(v=>v.observations).filter(o=>o.label!==r.title);
  const art=spellArt(r);
  return `<article class="entry-sheet recipe-sheet"><div class="entry-body">
   <header class="spell-heading">${pictogram(art,'wand','spell-hero-icon')}
    <div><h2 tabindex="-1">${esc(r.title)}</h2>
     <div class="spell-meta">${x.mps.length===1?`<span title="舊表消耗">${icon('bolt')}${x.mps[0]} MP</span>`:''}
      ${x.variants.length>1?`<span class="spell-conflict">${icon('alert')}${x.variants.length} 種舊表寫法</span>`:''}
     </div>
    </div>
   </header>
   ${x.variants.length>1?`<p class="recipe-conflict-summary">${esc(r.summary)}</p>${sharedComposition(x)}`:composition(x.variants[0],0,false,false)}
   ${state.type==='recipe'&&packBag(state.bag)&&x.variants.length>1?`<p class="bag-variant">目前材料符合寫法 ${x.variants.map((v,i)=>(!state.stone||v.gems.includes(state.stone.toUpperCase()))&&enough(v.gems,state.bag)?String.fromCharCode(65+i):null).filter(Boolean).join('、')}。舊配方有差異，請展開下方備註查看排列。</p>`:''}
   ${x.mps.length>1?`<p class="recipe-mp-diff">魔法消耗未確認：${x.mps.map(mp=>mp+' MP').join(' 或 ')}。</p>`:''}
   <p class="recipe-order">${esc(orderText)}</p>
   ${pair?`<div class="spell-pair">${icon('swap')}<span>前兩格對調</span><a data-catalogue-jump href="${esc(browseHref({type:'recipe',entry:pair.id}))}">對照 ${esc(pair.title)} ${icon('arrow')}</a></div>`:''}
   <details class="recipe-notes"><summary>${icon('book')}<span>備註：配方與來源</span>${icon('chevron')}</summary>
    ${x.variants.length>1?x.variants.map((v,i)=>composition(v,i,true,x.mps.length>1)).join(''):''}
    ${x.variants.length===1&&x.mps.length>1?`<ul>${x.variants[0].observations.map(o=>`<li>${o.mp} MP · ${attribution([o.source])}</li>`).join('')}</ul>`:''}
    ${x.note?`<p class="recipe-note">${esc(x.note)}</p>`:''}
    ${labels.length?`<ul>${labels.map(o=>`<li>${esc(o.label)} · ${esc(db.sources[o.source].name.split('｜')[0])}</li>`).join('')}</ul>`:''}
    <p>各欄位根據原表圖片及<a href="${esc(db.sources['recipe-legend'].url)}" target="_blank" rel="noopener noreferrer">天魂圖例</a>核對。數字代表合成欄位置，並非每次施法的消耗量。</p>
    <p><a href="${esc(db.sources['recipe-controls'].url)}" target="_blank" rel="noopener noreferrer">卡哇伊樂園操作說明</a>指出排列正確後才會顯示法術名稱，並未逐項驗證所有可能的排列。${art?` <a href="${esc(art.page)}" target="_blank" rel="noopener noreferrer">法術原圖出處</a>。`:''}</p>
    ${r.sources.includes('recipe-sauwima-tw')?`<p><a href="${esc(db.sources['recipe-sauwima-tw'].url)}" target="_blank" rel="noopener noreferrer">沙威馬論壇備份</a>與香港鏡像為同一表格，不作獨立佐證。</p>`:''}
   </details>
  </div></article>`;
 }
 function inspect(r){
  if(!r){inspector.innerHTML=`<div class="inspector-idle">${icon('book')}<p>請選取條目以查看詳情</p></div>`;return;}
  if(r.id==='word-magic'){
   inspector.innerHTML=`<article class="entry-sheet word-sheet"><div class="entry-body"><div class="entry-category">遊戲系統 · 對話指令</div><h2 tabindex="-1">言靈魔法</h2><p>在對話欄輸入以下字句。效果適用於玩家提供的版本。</p><table><thead><tr><th scope="col">輸入</th><th scope="col">效果</th></tr></thead><tbody>${r.facts.map(([phrase,effect])=>`<tr><th scope="row"><code>${esc(phrase)}</code></th><td>${esc(effect)}</td></tr>`).join('')}</tbody></table><details><summary>備註：版本差異與來源</summary><p>${esc(r.editionNote)}</p><ul>${r.sources.map(k=>db.sources[k]).map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a></li>`).join('')}</ul></details></div></article>`;
   return;
  }
  if(r.skill){
   const s=r.skill, guide=browseHref({type:'skill',entry:r.id});
   inspector.innerHTML=`<article class="entry-sheet skill-sheet"><div class="entry-body">
    <div class="entry-category"><span>${esc(r.tag)}</span><span>最高 ${s.max} 星</span></div>
    <h2 tabindex="-1">${esc(r.title)}</h2><p>${esc(r.summary)}</p>
    ${s.levels?`<dl class="original-values">${s.levels.map((v,i)=>`<div><dt>${i+1} 星</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:`<p>${esc(s.description)}</p>`}
    <h3>如何學習</h3><p>創角時可從 19 項技能中選擇 3 項。若要在二轉時學習此技能，請將下列導師留作第 19 位拜訪對象。</p>
    <div class="skill-mentor">${picture(artFor(r),'')}<div><strong>${esc(s.name)}</strong><br>${esc(s.place)} · ${esc(s.when)}</div></div>
    <a class="map-action" href="#/entry/quest-explorer?goal=${s.goal}&amp;station=${s.goal}">${icon('map')}查看此技能的二轉路線 ${icon('arrow')}</a>
    ${state.type!=='skill'?`<a class="stone-map" data-catalogue-jump href="${esc(guide)}">瀏覽全部 19 項技能 →</a>`:''}
    <details><summary>備註：技能與導師資料來源</summary><p>星級指技能等級，而非角色等級。導師位置及日夜差異詳見二轉路線。</p><ul>${r.sources.map(k=>db.sources[k]).map(v=>`<li><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.name)}</a></li>`).join('')}</ul></details></div></article>`;
   return;
  }
  if(r.recipe){inspector.innerHTML=recipeSheet(r);return;}
  const item=handbook.item,dojo=handbook.entrance, sword=r.id===item.id, atDojo=r.id===dojo.id, img=artFor(r), action=jump(r);
  const vendorGround=sword?world.places[item.vendorId]:null;
  const vendorShot=vendorGround?.hasGroundAtCoordinate?vendorGround.src:null;
  const backdrop=vendorShot?`<img class="exhibit-background" src="${esc(vendorShot)}" alt="">`:'';
  const photoLabel=r.kind==='monster'?(img?.caption??'尚無已核對的怪物圖片'):r.stone?'魔石原圖':sword&&vendorShot?'拉蘭城 · 舊版地面圖':img?.kind==='terrain'?(r.kind==='map'?'重建底圖':'地面局部圖'):img?'原站物品配圖':'分類圖示';
  const equipment=r.equipment?window.LS2Visuals.equipmentDetails(r,item):null;
  const numeric=equipment?equipment.values:r.xy?[['地面座標',coord(r.xy)]]:r.mapId?[['入口',coord(r.entrance)],['出口',coord(r.exit)]]:[];
  const related=[...new Set(r.related??[])].map(id=>entries.get(id)).filter(Boolean);
  const raw=r.stone?[]:equipment?.originalFields??r.facts??[];
  const links=(r.sources??[]).map(id=>db.sources[id]).filter(Boolean).filter((v,i,a)=>a.findIndex(w=>w.url===v.url)===i);
  inspector.innerHTML=`<article class="entry-sheet${r.stone?' stone-sheet':''}">
   <div class="exhibit ${img?.kind??'symbolic'}${vendorShot?' has-landscape':''}">
    ${backdrop}${picture(img,img?.kind==='sprite'?r.title+'原站配圖':'')}
    <span class="visual-fallback">${icon(glyphFor(r))}</span>
    ${r.kind==='monster'&&img?.url?`<a class="photo-label monster-plate-source" href="${esc(img.url)}" target="_blank" rel="noopener noreferrer">${esc(photoLabel)} · 查看原圖 ↗</a>`:`<span class="photo-label">${esc(photoLabel)}</span>`}
   </div>
   <div class="entry-body">
    <h2 tabindex="-1">${esc(r.title)}</h2>
    <div class="entry-category"><span>${esc(itemLabel(r))}</span>${tier(r)}${r.region!=='general'?`<span>${esc(db.regions[r.region])}</span>`:''}</div>
    ${r.stone&&recipes.byStone[r.id.slice(0,-4)]?.length?`<a class="stone-map recipe-shortcut" data-catalogue-jump href="${esc(browseHref({type:'recipe',stone:r.id.slice(0,-4)}))}">可合成 ${recipes.byStone[r.id.slice(0,-4)].length} 招魔法 ${icon('arrow')}</a>`:''}
    ${numeric.length?`<dl class="entry-values">${numeric.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}
    ${equipment&&['partial','conflict'].includes(r.status)?`<p class="caution equipment-status">${esc(db.statuses[r.status])}</p>`:''}
    ${equipment?.uncertain.length?`<p class="caution">${esc(equipment.uncertain.join('、'))}的記錄不一致，確切數值未確認。</p>`:''}
    ${window.LS2Visuals.resistance(r)}
    ${!r.acquisition||r.note?`<div class="entry-blurb">${atDojo?`<h3>入迷宮前</h3><p>${esc(dojo.prerequisite)}</p><p class="caution">${esc(dojo.caution)}</p>`:`${!r.acquisition?`<p>${esc(sword?item.vendorNote:r.summary)}</p>`:''}${r.note?`<p class="caution">${esc(r.note)}</p>`:''}`}</div>`:''}
    ${action?`<a class="map-action" href="${esc(action.url)}">${icon('map')}${esc(action.label)}${icon('arrow')}</a>`:''}
    ${window.LS2Visuals.acquisition(r)}
    ${r.loot||r.droppedBy&&!r.acquisition?`<section class="loot-index"><h3>${r.loot?'可掉落的寶物':'掉落此物的怪物'}</h3>${(r.loot||r.droppedBy).map(id=>{const t=entries.get(id);return `<a data-catalogue-jump href="${esc(browseHref({type:categoryOf(t),entry:id}))}">${pictogram(artFor(t),glyphFor(t),'table-icon')}<strong>${esc(t.title)}</strong><small>${esc(t.area||t.tag||'')}</small>${icon('arrow')}</a>`;}).join('')}<small>${esc(r.lootNote??'只列已找到的記錄；掉落率未確認。')}</small></section>`:''}
    ${r.stone?stoneDetails(r.stone):''}
    ${r.stone?gemRecipes(r):''}
    ${r.stone?stoneNotes(r.stone):''}
    ${r.id==='magic-gems'?`<a class="map-action" data-catalogue-jump href="${browseHref({type:'recipe'})}">${icon('wand')}查看全部魔法配方 ${icon('arrow')}</a>`:''}
    ${r.kind==='quest'?`<a class="map-action" href="#/entry/${esc(r.id)}">${icon('flag')}查看完整任務攻略 ${icon('arrow')}</a>`:''}
    ${r.steps?.length?`<details><summary>任務流程</summary><ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></details>`:''}
    ${related.length?`<details><summary>相關條目</summary><ul class="related-list">${related.map(p=>`<li><a data-catalogue-jump href="${esc(browseHref({type:categoryOf(p),entry:p.id}))}"><span>${esc(p.title)}</span>${icon('arrow')}</a></li>`).join('')}</ul></details>`:''}
    ${equipment?.supplementary.length?`<details class="equipment-supplementary"><summary>備註：補充與差異</summary><dl class="original-values">${equipment.supplementary.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>`:''}
    <details><summary>原表與資料來源</summary>
     ${raw.length?`<dl class="original-values">${raw.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}
     ${r.variants?.length?`<p>${r.variants.map(v=>esc(coord(v.xy)+' · '+(db.sources[v.source]?.name??''))).join('<br>')}</p>`:''}
     <ul class="sources">${links.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)} ${icon('external')}</a></li>`).join('')}</ul>
     <p>「已對照」指文獻記錄相符，不代表已在現行版本實測。</p>
    </details>
   </div>
  </article>`;
 }
 const categoryHref=type=>type==='map'?'#/maps':type==='quest'?'#/quests':browseHref({type});
 const sample=(id,cls='')=>{const r=entries.get(id);return r?pictogram(r.recipe?spellArt(r):artFor(r),glyphFor(r),cls):pictogram(null,'book',cls);};
 function renderDirectory(){
  if(directory.childElementCount)return;
  const template=document.getElementById('cover-template');
  template.after(template.content.cloneNode(true));
  const total=type=>db.records.filter(r=>categoryOf(r)===type).length;
  const link=(href,name,detail,sigil,count=null)=>`<a class="directory-door" href="${href}"><span class="directory-sigil" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#folio-${sigil}"/></svg></span><span class="door-label"><strong>${name}</strong><small>${detail}</small></span>${count===null?'':`<span class="door-total">${count} 筆</span>`}${icon('arrow')}</a>`;
  const category=(type,detail,sigil,count=null)=>link(categoryHref(type),type==='map'?'互動地圖':types[type],detail,sigil,count);
  const list=(doors,cls)=>`<ul class="${cls}" role="list">${doors.map(door=>`<li>${door}</li>`).join('')}</ul>`;
  const group=(title,tone,doors)=>`<section class="directory-section sigil-${tone}"><h3>${title}</h3>${list(doors,'home-doors')}</section>`;
  const promotions=list([
   link('#/entry/quest-adventurer','一轉 · 冒險者','取得光輝魚鱗','fish-scale'),
   link('#/entry/quest-explorer','二轉 · 探險家','砂時鐘與十九位導師路線','sand-clock'),
   link('#/entry/quest-hero','三轉 · 勇者','黑島與白島任務','hero-crown')
  ],'home-subdoors');
  directory.innerHTML=`<h2 class="home-index-title">全部分類</h2><div class="home-index-groups">
   ${group('裝備與魔法','copper',[
    category('item','武器、裝備與任務道具','armoury',total('item')),
    category('gem','原圖與取得方法','magic-stone',total('gem')),
    category('recipe','依持有魔石篩選','spell-formula',total('recipe')),
    link('#/catalogue/systems?entry=word-magic','言靈魔法','對話指令及效果','spoken-spell')
   ])}
   ${group('角色與任務','fern',[
    link('#/tools/star-planner','轉職等級計算機','技能星數與練級路線','star-planner'),
    category('skill','技能效果與學習方式','skill-tome'),
    category('system','角色階級與遊戲機制','rank-dial'),
    category('quest','委託、獎勵及前置條件','quest-scroll')+promotions
   ])}
   ${group('地圖與探索','river',[
    category('map','世界地圖、地標與交通','fold-map'),
    link('#/maps/routes','迷宮樓層','查看樓層及步行路線','dungeon-stairs'),
    link('#/maps/archive','舊攻略圖','按地區查找原圖','archive-plates'),
    link('#/maps/timecastle','時空城轉場','入口時段、樓層地圖與傳送座標','time-gate'),
    category('place','村莊、商店與座標','village'),
    link('#/catalogue/monsters','怪物與掉寶','按怪物或寶物名稱查找掉落','monster-loot')
   ])}</div>${window.LS2Changelog.render({preview:true})}`;
 }
 function hideSuggestions(){suggest.hidden=true;suggestStatus.textContent='';}
 function showSuggestions(){
  clearing.hidden=!q.value;
  const query=q.value.trim().slice(0,100);
  if(!query){hideSuggestions();suggest.replaceChildren();return;}
  const list=matches({view:'search',type:'all',query}), href=browseHref({q:query});
  suggest.innerHTML=list.length?`<ul aria-label="搜尋建議">${list.slice(0,5).map(r=>`<li><a ${r.kind==='quest'?'':'data-catalogue-jump'} href="${esc(r.kind==='quest'?'#/entry/'+r.id:browseHref({type:categoryOf(r),entry:r.id}))}">
    ${sample(r.id,'suggestion-icon')}<strong>${esc(r.title)}</strong><small>${esc(types[categoryOf(r)])}</small>${icon('chevron')}
   </a></li>`).join('')}</ul><a class="search-more" data-catalogue-jump href="${esc(href)}">查看搜尋結果 <span>${list.length} 筆 ${icon('arrow')}</span></a>`
   :'<p>找不到相符條目，請嘗試別名或 XY 座標。</p>';
  suggest.hidden=false;suggestStatus.textContent=list.length?`${list.length} 筆搜尋結果`:'找不到相符條目';
 }
 function syncSurface(){
  const atHome=state.view==='home', label=atHome?'樂園圖鑑':state.view==='search'?'搜尋圖鑑':types[state.type];
  home.classList.toggle('is-directory',atHome);
  home.classList.toggle('is-catalogue-page',!atHome);
  library.hidden=atHome;directory.hidden=!atHome;crumb.hidden=atHome;
  equipmentFilter.hidden=state.type!=='item';
  document.getElementById('skills-door').hidden=state.type!=='system';
  crumb.querySelector('[aria-current]').textContent=label;title.textContent=label;
  document.title=label+'｜樂園資料庫';
  q.placeholder=state.view==='category'?'搜尋'+label+'…':'搜尋名稱、別名或 XY 座標…';
  clearing.hidden=!q.value;
  if(atHome){renderDirectory();hideSuggestions();return;}
  if(state.type==='item')syncEquipment();
  hideSuggestions();
  switcher.querySelector('nav').innerHTML=Object.entries(types).map(([type,label])=>`<a href="${esc(type==='all'?browseHref({q:state.query}):categoryHref(type))}" ${state.type===type?'aria-current="page"':''}>${icon(icons[type]??'search')}${esc(type==='all'?'搜尋全站':type==='map'?'互動地圖':label)}</a>`).join('');
 }
 equipmentFilter.innerHTML=`<div class="equipment-families" role="group" aria-label="裝備類型">
  ${ef.groups.family.map(([key,label,glyph])=>`<button type="button" data-family="${key}" aria-pressed="false">${icon(glyph)}<span>${label}</span></button>`).join('')}
 </div><div class="equipment-refinements">
  ${[['tier','色階'],['price','價格記錄'],['resistance','魔法抗性'],['sort','排序']].map(([key,label])=>`<label><span>${label}</span><select name="${key}">${ef.groups[key].map(([value,caption])=>`<option value="${value}">${caption}</option>`).join('')}</select></label>`).join('')}
  <button type="button" class="equipment-reset" hidden>${icon('close')}重設篩選</button>
 </div>
 ${res.reports.map(report=>`<details class="resistance-report" data-report="${esc(report.type)}" hidden>
  <summary>${esc(res.labels[report.type][0])}傷減免實測：${report.total}% 配裝與名稱待核對項目</summary>
  <div>
   <p><strong>${esc(report.skill)} 8 星（${report.skillPercent}%）＋裝備 ${report.gearPercent}% ＝ ${report.total}%</strong></p>
   <p>${report.gear.map(([name,percent])=>esc(name)+' '+percent+'%').join('、')}。${esc(report.observation)}</p>
   <h3>實測數值已提供，物品名稱待核對</h3>
   <ul>${report.pending.map(([name,percent,note])=>`<li><strong>${esc(name)}：${esc(res.labels[report.type])}傷害 −${percent}%</strong>　${esc(note)}</li>`).join('')}</ul>
  </div>
 </details>`).join('')}`;
 function syncEquipment(){
  for(const b of equipmentFilter.querySelectorAll('[data-family]'))b.setAttribute('aria-pressed',String(b.dataset.family===state.filter.family));
  for(const select of equipmentFilter.querySelectorAll('select'))select.value=state.filter[select.name];
  equipmentFilter.querySelector('.equipment-reset').hidden=!ef.keys.some(k=>state.filter[k]);
  for(const report of equipmentFilter.querySelectorAll('.resistance-report')){
   report.hidden=!['recorded',report.dataset.report,report.dataset.report+'-tested'].includes(state.filter.resistance);
  }
 }
 function equipmentChange(filter){
  state={...state,filter,page:1,id:null};render('push');
 }
 equipmentFilter.addEventListener('click',e=>{
  const family=e.target.closest('[data-family]');
  if(family&&family.dataset.family!==state.filter.family)equipmentChange({...state.filter,family:family.dataset.family});
  if(e.target.closest('.equipment-reset')){
   equipmentChange(ef.read(new URLSearchParams()));
   equipmentFilter.querySelector('[data-family=""]').focus({preventScroll:true});
  }
 });
 equipmentFilter.addEventListener('change',e=>{
  if(e.target.matches('select')&&ef.keys.includes(e.target.name))equipmentChange({...state.filter,[e.target.name]:e.target.value});
 });
 function render(updateURL){
  syncSurface();
  if(state.view==='home'){
   home.classList.remove('is-recipe-view');tiles.replaceChildren();inspector.replaceChildren();paging.replaceChildren();
   if(updateURL)commit(updateURL);
   return;
  }
  const batch=pageSize();
  const list=matches(), pages=Math.max(1,Math.ceil(list.length/batch));
  state.page=Math.min(pages,state.page);
  const shown=list.slice((state.page-1)*batch,state.page*batch);
  const current=shown.find(r=>r.id===state.id)??(state.type==='recipe'||state.type==='skill'||state.query?shown[0]:null)??null;
  const spellView=state.type==='recipe'||state.type==='skill'||Boolean(current?.recipe);
  state.id=current?.id??null;
  if(updateURL)commit(updateURL);
  browseTitle.textContent=state.query?'搜尋結果':state.type==='recipe'?'瀏覽法術':state.type==='gem'?'魔石取得一覽':state.view==='search'?'搜尋結果':'瀏覽條目';
  counter.textContent=state.type==='recipe'?`${list.length} 招${packBag(state.bag)?' · 材料相符':''}`:`${list.length} 筆條目`;
  home.classList.toggle('is-recipe-view',spellView);
  layout.classList.toggle('layout--recipes',spellView);
  layout.classList.toggle('layout--empty',spellView&&!shown.length);
  layout.classList.toggle('layout--catalogue-list',!spellView&&!current);
  inspector.hidden=!current;
  inspector.setAttribute('aria-label',current?.skill?'技能詳情':spellView?'配方詳情':'條目快覽');
  if(spellView && layout.firstElementChild!==inspector)layout.prepend(inspector);
  else if(!spellView && layout.lastElementChild!==inspector)layout.append(inspector);
  indexHead.hidden=!spellView||!shown.length;
  indexTitle.querySelector('span').textContent=state.type==='skill'?'技能索引':state.type==='recipe'?'法術索引':'搜尋結果';
  jumpIndex.title=state.type==='skill'?'選擇技能':'選擇法術';jumpIndex.setAttribute('aria-label',jumpIndex.title);
  jumpIndex.hidden=!spellView||!shown.length;
  syncBag();
  materialFilter.hidden=!state.stone;
  materialFilter.innerHTML=state.stone?`<span>用到 ${esc(state.stone.toUpperCase())} 魔石（任何來源）</span><a class="stone-map" data-catalogue-jump href="${esc(browseHref({type:'recipe',q:state.query,bag:state.bag}))}">清除魔石篩選</a>`:'';
  tiles.innerHTML=shown.length?(state.type==='item'?equipmentTable(shown):state.type==='gem'?gemFinder(shown):`<div class="record-grid">${shown.map(r=>tile(r,r.id===state.id,spellView)).join('')}</div>`):
   `<div class="empty"><h2>${state.query?`找不到「${esc(state.query)}」`:state.view==='search'?'請輸入名稱或座標':'沒有符合條件的條目'}</h2>
    <p>${state.view==='search'&&!state.query?'也可從圖鑑首頁選擇分類。':packBag(state.bag)?'沒有配方符合目前的魔石種類、數量及搜尋條件。請調整持有數量，或清除篩選。':'請嘗試別名或座標，或清除搜尋條件。'}</p>
    ${state.query||state.stone||packBag(state.bag)||(state.type==='item'&&ef.keys.some(k=>state.filter[k]))?'<button type="button" data-reset>清除篩選</button>':'<a href="#/home">返回分類入口 →</a>'}</div>`;
  paging.innerHTML=pages>1?`<button type="button" data-page="${state.page-1}" aria-label="上一頁" title="上一頁" ${state.page===1?'disabled':''}>${spellView?icon('chevron'):'上一頁'}</button><span>${state.page} / ${pages}</span><button type="button" data-page="${state.page+1}" aria-label="下一頁" title="下一頁" ${state.page===pages?'disabled':''}>${spellView?icon('chevron'):'下一頁'}</button>`:'';
  inspect(current);
 }
 function select(id){
  if(!entries.has(id))return;
  state.id=id;
  render('push');
  focusDetail();
 }
 function focusDetail(){
  const heading=inspector.querySelector('h2');
  heading?.focus({preventScroll:true});
  if(matchMedia('(max-width: 820px)').matches)heading?.scrollIntoView({block:'start'});
 }
 jumpIndex.addEventListener('click',()=>{
  indexTitle.focus({preventScroll:true});indexTitle.scrollIntoView({block:'start'});
 });
 const viewKey=()=>state.view+'-'+state.type;
 function applyLocation(hash){
  state=read(hash);q.value=state.query;switcher.open=false;resolvePage();
 }
 function goTo(hash,focus='heading'){
  const prior=viewKey();applyLocation(hash);render('push');
  if(prior!==viewKey())window.scrollTo(0,0);
  if(focus==='entry'&&state.id)focusDetail();
  else title.focus({preventScroll:true});
 }
 function search(){
  if(state.view==='home'){showSuggestions();return;}
  state={...state,query:q.value.trim().slice(0,100),page:1,id:null};render('replace');
 }
 q.addEventListener('input',event=>{if(!event.isComposing)search();});
 q.addEventListener('compositionend',search);
 q.addEventListener('focus',()=>{if(state.view==='home'&&q.value)showSuggestions();});
 q.closest('form').addEventListener('submit',event=>{
  event.preventDefault();
  const query=q.value.trim().slice(0,100);
  if(state.view==='home'){if(query)goTo(browseHref({q:query}));}
  else select(state.id??tiles.querySelector('.record')?.dataset.entry);
 });
 clearing.addEventListener('click',()=>{q.value='';search();q.focus();});
 home.querySelectorAll('[data-example]').forEach(button=>button.addEventListener('click',()=>{
  const query=button.dataset.example,r=matches({view:'search',type:'all',query})[0];
  goTo(browseHref({q:query,entry:r?.id}),'entry');
 }));
 finderStack.addEventListener('focusout',e=>{if(e.relatedTarget&&!finderStack.contains(e.relatedTarget))hideSuggestions();});
 finderStack.addEventListener('keydown',e=>{
  if(suggest.hidden||e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();q.focus();hideSuggestions();return;}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;
  const links=[...suggest.querySelectorAll('a')];if(!links.length)return;
  const pos=links.indexOf(e.target),next=e.key==='ArrowDown'?Math.min(pos+1,links.length-1):pos-1;
  e.preventDefault();(links[next]??q).focus();
 });
 switcher.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&switcher.open){e.preventDefault();switcher.open=false;switcher.querySelector('summary').focus();}
 });
 paging.addEventListener('click',event=>{
  const b=event.target.closest('[data-page]');
  if(!b||b.disabled)return;
  state.page=+b.dataset.page; state.id=null;render('push');
  tiles.querySelector('.record')?.focus({preventScroll:true});
  (layout.classList.contains('layout--recipes')?indexHead:browseTitle).scrollIntoView({block:'nearest'});
 });
 document.addEventListener('click',event=>{
  if(home.hidden||!home.contains(event.target))return;
  const hop=event.target.closest('[data-catalogue-jump]');
  if(hop&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){
   event.preventDefault();
   goTo(hop.hash,read(hop.hash).id?'entry':'heading');
   return;
  }
  const link=event.target.closest('[data-entry]');
  if(link&&tiles.contains(link)&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();select(link.dataset.entry);}
  if(event.target.closest('[data-reset]')){state={...state,query:'',stone:null,bag:{},filter:ef.read(new URLSearchParams()),page:1,id:null};q.value='';render('push');q.focus();}
 });
 document.addEventListener('pointerdown',e=>{if(!finderStack.contains(e.target))hideSuggestions();if(!switcher.contains(e.target))switcher.open=false;});
 document.addEventListener('error',event=>{
  if(!(event.target instanceof HTMLImageElement))return;
  const pictogram=event.target.closest('.atlas-pictogram');
  if(pictogram){pictogram.classList.remove('has-image');event.target.hidden=true;return;}
  const parent=event.target.closest('.record-art,.exhibit');
  if(parent&&event.target.classList.contains('exhibit-background'))event.target.hidden=true;
  else if(parent){event.target.hidden=true;parent.classList.add('missing-art');}
 },true);
 document.addEventListener('keydown',event=>{if(!home.hidden&&event.key==='/'&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.target.matches('input,textarea,select,[contenteditable=true]')){event.preventDefault();q.focus();}});
 window.addEventListener('hashchange',()=>{
  if(!catalogueRoute(location.hash))return;
  const prior=viewKey();
  applyLocation(location.hash);
  render(location.hash && !location.hash.startsWith('#/')?'replace':undefined);
  if(!home.hidden&&prior!==viewKey()){window.scrollTo(0,0);title.focus({preventScroll:true});}
 });
 // Resolve the selected record on pasted URLs, even if it is outside page one.
 function resolvePage(){
  if(state.id){
   const i=matches().findIndex(r=>r.id===state.id);
   if(i>=0)state.page=Math.floor(i/pageSize())+1;
  }
 }
 window.LS2AtlasCatalogue={isRoute:catalogueRoute};
 if(catalogueRoute(location.hash)){
  applyLocation(location.hash);
  render(location.hash&&!location.hash.startsWith('#/')?'replace':undefined);
 }
})();
