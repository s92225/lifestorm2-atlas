/* Original artwork stays separate from facts; category pictograms are never game art. */
(() => {
 const db=window.LS2,media=window.LS2Media;
 for(const r of db.records)r.art=media.entries[r.equipment?.id??r.id]??null;
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
 const weaponIcons={'弓':'bow','劍':'sword','槍':'spear','斧':'axe','杖':'wand','爪':'claw'};
 function categoryIcon(r){
  if(r.equipment)return weaponIcons[r.equipment.family]??"book";
  if(r.kind==='item')return /信|證/.test(r.title)?'letter':/礦|魚鱗|石|珠/.test(r.title)?'gem':'box';
  if(r.kind==='place'&&/迷宮|洞|礦|隧道/.test(r.title))return 'cave';
  return db.types[r.kind]?.icon??'image';
 }
 function context(r){
  if(r.art)return {kind:'sprite',src:r.art.src,caption:r.art.caption??'物品外觀',source:r.art.page,width:r.art.width,height:r.art.height};
  const ground=r.kind==='place'&&window.LS2WorldData?.places[r.id];
  if(ground?.hasGroundAtCoordinate)return {kind:'ground',src:ground.src,caption:'地面入口周邊 · 非室內圖',width:ground.width,height:ground.height};
  const map=window.atlasRoutes.find(m=>r.kind==='map'?m.key===r.map:r.mapId===m.id||r.map===m.key);
  if(map)return {kind:'map',route:map,caption:(r.kind==='map'?'路線圖：':'相關路線：')+map.mapName};
  return null;
 }
 function routeSVG(map,cls=''){
  return `<svg class="route-preview ${cls}" viewBox="0 0 ${map.width} ${map.height}" role="img" aria-label="${e(map.mapName)}紅線預覽"><image href="../interactive-map/tiles/${map.id}.webp" width="${map.width}" height="${map.height}"/>${map.walking.map(s=>`<polyline points="${s.points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${s.gap?'#ffb8a0':'#ff785f'}" stroke-width="2" ${s.gap?'stroke-dasharray="4 4"':''} vector-effect="non-scaling-stroke"/>`).join('')}</svg>`;
 }
 function thumbnail(r,size='small'){
  const fallback=`<span class="art-fallback">${icon(categoryIcon(r))}</span>`;
  if(r.art)return `<span class="entry-thumb sprite-thumb ${size}" data-art="original"><img src="${e(r.art.src)}" width="${r.art.width}" height="${r.art.height}" loading="lazy" alt="">${fallback}</span>`;
  if(r.kind==='place'&&window.LS2WorldData?.places[r.id]?.hasGroundAtCoordinate)return `<span class="entry-thumb ground-thumb ${size}" title="${e(r.title)}地面周邊，非室內圖"><img src="assets/world-previews/${e(r.id)}.webp" width="240" height="180" loading="lazy" decoding="async" alt="">${fallback}</span>`;
  if(r.kind==='map'){const c=context(r);if(c)return `<span class="entry-thumb map-thumb ${size}">${routeSVG(c.route)}</span>`;}
  return `<span class="entry-thumb symbolic-thumb ${size}" title="分類圖示，暫無對應原圖">${icon(categoryIcon(r))}<span class="sr">分類圖示，非遊戲原圖。</span></span>`;
 }
 function stats(r,limit=2){
  const pairs=[...(r.equipment?.stats??'').matchAll(/\b(ATK|DEF|HP|MP|STR)\s*([+\-±]?\d+|\+\?)/g)].slice(0,limit);
  const names={ATK:['sword','攻擊'],DEF:['shield','防禦'],HP:['heart','體力'],MP:['gem','魔法力'],STR:['target','力量']};
  return pairs.map(([,name,value])=>`<span class="stat" title="${names[name][1]} ${name} ${e(value)}" aria-label="${names[name][1]} ${name} ${e(value)}">${icon(names[name][0])}<span class="stat-code">${name}</span><b>${e(value)}</b></span>`).join('');
 }
 function equipmentDetails(r,handbookItem){
  const q=r.equipment,quick=r.id===handbookItem?.id;
  const ability=quick?handbookItem.attack:q.stats??'未記錄',price=quick?handbookItem.price:q.price??'未記錄';
  const localizedPrice=price==='非売品'?'非賣品':price;
  const values=[[quick?'攻擊':'能力',ability==='無し'?'無':ability],[quick?'售價':'價格',localizedPrice]];
  const tiers=q.tierCorrection==='player'
   ?[['原表裝備色階',q.tierOriginal],['色階更正','依玩家更正：'+q.tier]]
   :q.tier?[['原表裝備色階',q.tier+' · '+q.tierOriginal]]:[];
  const originalFields=[[r.armor?'防具類型':'武器類型',q.family],...tiers,['原表價格',q.price??'未記錄'],['原表能力',q.stats??'未記錄'],...(r.facts??[])];
  const compact=value=>String(value).replace(/\s/g,'');
  const priceKey=value=>compact(value).replace(/非売品/g,'非賣品').replace(/(?<=\d),(?=\d{3}(?:,\d{3})*(?:\.\d+)?(?:[^\d,]|$))/g,'');
  const statCodes={攻擊:'ATK',防禦:'DEF',體力:'HP',魔法力:'MP',力量:'STR',ATK:'ATK',DEF:'DEF',HP:'HP',MP:'MP',STR:'STR'};
  const abilityTokens=new Set([...String(ability).matchAll(/\b(ATK|DEF|HP|MP|STR)\s*([+\-±]?\d+(?:\.\d+)?|\+\?)(?=$|[\s,，])/g)].map(([,code,value])=>code+value));
  const supplementary=[['原表能力',q.stats??'未記錄'],['原表價格',q.price??'未記錄'],...(r.facts??[])].filter(([label,value])=>{
   if(['原表價格','舊記價格','舊記售價','價格','販售'].includes(label))return priceKey(value)!==priceKey(price);
   if(['原表能力','能力'].includes(label))return compact(value)!==compact(ability);
   const code=statCodes[label],pair=compact(value).match(/^(ATK|DEF|HP|MP|STR)([+\-±]?\d+(?:\.\d+)?|\+\?)$/);
   return !code||!pair||pair[1]!==code||!abilityTokens.has(pair[0]);
  });
  const uncertain=[...new Set(supplementary.flatMap(([label,value])=>{
   if(['原表價格','舊記價格','舊記售價','價格'].includes(label))return ['價格'];
   if(label==='能力'||label==='原表能力')return ['能力值'];
   if(statCodes[label]&&[...abilityTokens].some(t=>t.startsWith(statCodes[label])))return [label];
   return [];
  }))];
  return {values,supplementary,originalFields,uncertain};
 }
 function acquisition(r,level='h3'){
  const a=r.acquisition;if(!a)return '';
  const source=a.source&&db.sources[a.source],noteHeading=level==='h2'?'h3':'h4',web=a.edition==='web';
  return `<section class="item-acquisition"><${level}>取得方式</${level}>
   ${web?'':'<p class="acquisition-rank">舊表裝備階級：'+e(a.rank)+(a.onlySword?' · 只限劍士':'')+'</p>'}
   <dl>${a.methods.map(m=>`<div><dt>${e(m.kind)}</dt><dd>${m.link?`<a href="${e(m.link)}">${e(m.text)} <span aria-hidden="true">→</span></a>`:e(m.text)}</dd></div>`).join('')}</dl>
   ${a.notes?.length?`<${noteHeading} class="acquisition-notes-title">裝備效果與備註</${noteHeading}><dl class="acquisition-notes">${a.notes.map(([label,text])=>`<div><dt>${e(label)}</dt><dd>${e(text)}</dd></div>`).join('')}</dl>`:''}
   ${a.notice?`<p class="caution">${e(a.notice)}</p>`:''}
   ${a.sourceNotes?.length?`<details class="reference-disclosure"><summary>備註：來源差異</summary><ul>${a.sourceNotes.map(text=>`<li>${e(text)}</li>`).join('')}</ul></details>`:''}
   ${source?`<p class="acquisition-rank"><a href="${e(source.url)}" target="_blank" rel="noopener noreferrer">查看原表備註 ${icon('external')}</a></p>`:''}
   ${a.image?`<a class="acquisition-art" href="${e(a.image.src)}" target="_blank" rel="noopener"><img src="${e(a.image.src)}" width="${a.image.width}" height="${a.image.height}" alt=""><span>查看《神兵利器》原圖<small>${a.title!==r.title?'舊表名稱：'+e(a.title):'樂園聖門網'}</small></span>${icon('external')}</a>`:
    !web&&(!source||r.sources.includes('sacred-swords'))?`<p class="acquisition-rank">《神兵利器》未附這件裝備的圖片。</p>`:''}
   <small class="acquisition-rank">${web?'網頁版玩家回報':'舊版攻略記錄'}${a.methods.some(m=>m.kind==='怪物掉落')?'；掉落率未確認':''}。</small>
  </section>`;
 }
 function resistance(r,level='h3'){
  const model=window.LS2Resistance,rows=model?.forItem(r)??[];if(!rows.length)return '';
  return `<section class="resistance-detail"><${level}>魔法抗性</${level}><dl>
   ${rows.map(row=>`<div><dt>${e(model.labels[row.type])}</dt><dd><strong>${row.percent!==null?`傷害 −${row.percent}%`:row.change==='up'?'抗性提高':'抗性降低'}</strong>
    <small>${row.percent!==null?'玩家實測':row.type==='all'?'舊表記錄 · 涵蓋屬性及幅度未確認':'舊表記錄 · 幅度未確認'}</small></dd></div>`).join('')}
  </dl></section>`;
 }
 function feature(r){
  const c=context(r);if(!c)return '';
  if(c.kind==='ground')return `<figure class="entry-figure ground-figure"><a class="enlarge-image place-map-link world-record-cta" href="#/maps/place-${r.id}" aria-label="在互動地圖查看${e(r.title)}地面入口周邊"><img class="ground-art" src="${e(c.src)}" width="${c.width}" height="${c.height}" alt="${e(r.title)}地面入口周邊，非室內圖" decoding="async"><span class="expand-mark">${icon('map')}開啟地圖 ${icon('arrow')}</span><span class="media-error" hidden>圖片未能載入，可開啟互動地圖重試。</span></a><figcaption>${e(c.caption)}</figcaption></figure>`;
  const picture=c.kind==='map'?routeSVG(c.route):`<img class="${c.kind==='sprite'?'pixel-art':'region-art'}" src="${e(c.src)}" alt="${e(c.kind==='sprite'?r.title+'原網站配圖':'隆特尼亞區域圖')}" ${c.width?`width="${c.width}" height="${c.height}"`:''}>`;
  return `<figure class="entry-figure ${c.kind}-figure"><button class="enlarge-image" data-media="${r.id}" type="button" aria-label="放大${e(r.title)}圖片">${picture}<span class="expand-mark">${icon('expand')}</span><span class="media-error" hidden>圖片未能載入</span></button><figcaption>${e(c.caption)}</figcaption></figure>`;
 }
 window.LS2Visuals={categoryIcon,thumbnail,stats,equipmentDetails,acquisition,resistance,feature,context,routeSVG,weaponIcons};
 const dialog=document.getElementById('image-dialog'),close=document.getElementById('close-image');let returnTo=null;
 document.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-media]');if(!trigger)return;
  const r=db.records.find(r=>r.id===trigger.dataset.media),c=r&&context(r);if(!c)return;
  returnTo=trigger;document.getElementById('image-dialog-title').textContent=r.title;
  document.getElementById('image-dialog-body').innerHTML=`<div class="lightbox-picture ${c.kind}">${c.kind==='map'?routeSVG(c.route):`<img src="${e(c.src)}" width="${c.width}" height="${c.height}" alt="${e(c.caption+'：'+r.title)}">`}<p class="media-error" hidden>圖片未能載入，條目資料仍可查閱。</p></div><p class="lightbox-caption">${e(c.caption)}</p>${c.source?`<details class="reference-disclosure image-reference"><summary>圖片來源與備註</summary><div class="reference-body"><a class="image-source" href="${e(c.source)}" target="_blank" rel="noopener noreferrer">配圖來源：${e(db.sources[r.art?.source]?.name??'原圖頁面')} ${icon('external')}</a><p class="lightbox-note">部分物品共用外觀。圖片版權屬原權利人所有。</p></div></details>`:''}`;
  dialog.showModal();close.focus();
 });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();}});
 dialog.addEventListener('close',()=>{if(returnTo?.isConnected)returnTo.focus({preventScroll:true});});
 window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
 document.addEventListener('error',event=>{
  const target=event.target;if(!(target instanceof HTMLImageElement))return;
  const thumb=target.closest('.entry-thumb');if(thumb){thumb.classList.add('image-failed');target.hidden=true;}
  const figure=target.closest('.enlarge-image,.lightbox-picture');if(figure){target.hidden=true;const error=figure.querySelector('.media-error');if(error)error.hidden=false;}
 },true);
})();
