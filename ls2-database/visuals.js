/* Original artwork stays separate from facts; category pictograms are never game art. */
(() => {
 const db=window.LS2,media=window.LS2Media;
 for(const r of db.records)r.art=media.entries[r.equipment?.id??r.id]??null;
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=n=>`<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
 const weaponIcons={'弓':'bow','劍':'sword','槍':'spear','斧':'axe','杖':'wand','爪':'claw'};
 function categoryIcon(r){
  if(r.equipment)return weaponIcons[r.equipment.family];
  if(r.kind==='item')return /信|證/.test(r.title)?'letter':/礦|魚鱗|石|珠/.test(r.title)?'gem':'box';
  if(r.kind==='place'&&/迷宮|洞|礦|隧道/.test(r.title))return 'cave';
  return db.types[r.kind]?.icon??'image';
 }
 function context(r){
  if(r.art)return {kind:'sprite',src:r.art.src,caption:'物品外觀',source:r.art.page,width:r.art.width,height:r.art.height};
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
 function feature(r){
  const c=context(r);if(!c)return '';
  if(c.kind==='ground')return `<figure class="entry-figure ground-figure"><a class="enlarge-image place-map-link world-record-cta" href="#/maps/place-${r.id}" aria-label="在互動地圖查看${e(r.title)}地面入口周邊"><img class="ground-art" src="${e(c.src)}" width="${c.width}" height="${c.height}" alt="${e(r.title)}地面入口周邊，非室內圖" decoding="async"><span class="expand-mark">${icon('map')}開啟地圖 ${icon('arrow')}</span><span class="media-error" hidden>圖片未能載入，可開啟互動地圖重試。</span></a><figcaption>${e(c.caption)}</figcaption></figure>`;
  const picture=c.kind==='map'?routeSVG(c.route):`<img class="${c.kind==='sprite'?'pixel-art':'region-art'}" src="${e(c.src)}" alt="${e(c.kind==='sprite'?r.title+'原網站配圖':'隆特尼亞區域圖')}" ${c.width?`width="${c.width}" height="${c.height}"`:''}>`;
  return `<figure class="entry-figure ${c.kind}-figure"><button class="enlarge-image" data-media="${r.id}" type="button" aria-label="放大${e(r.title)}圖片">${picture}<span class="expand-mark">${icon('expand')}</span><span class="media-error" hidden>圖片未能載入</span></button><figcaption>${e(c.caption)}</figcaption></figure>`;
 }
 window.LS2Visuals={categoryIcon,thumbnail,stats,feature,context,routeSVG,weaponIcons};
 const dialog=document.getElementById('image-dialog'),close=document.getElementById('close-image');let returnTo=null;
 document.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-media]');if(!trigger)return;
  const r=db.records.find(r=>r.id===trigger.dataset.media),c=r&&context(r);if(!c)return;
  returnTo=trigger;document.getElementById('image-dialog-title').textContent=r.title;
  document.getElementById('image-dialog-body').innerHTML=`<div class="lightbox-picture ${c.kind}">${c.kind==='map'?routeSVG(c.route):`<img src="${e(c.src)}" width="${c.width}" height="${c.height}" alt="${e(c.caption+'：'+r.title)}">`}<p class="media-error" hidden>圖片未能載入，條目資料仍可查閱。</p></div><p class="lightbox-caption">${e(c.caption)}</p>${c.source?`<details class="reference-disclosure image-reference"><summary>圖片來源與備註</summary><div class="reference-body"><a class="image-source" href="${e(c.source)}" target="_blank" rel="noopener noreferrer">配圖來源：${e(r.art.source==='gem-art'?'幻殺傭兵團':'風之樂園')} ${icon('external')}</a><p class="lightbox-note">原表有外觀共用情況；圖片不代表現行遊戲實測。公開重刊授權待確認。</p></div></details>`:''}`;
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
