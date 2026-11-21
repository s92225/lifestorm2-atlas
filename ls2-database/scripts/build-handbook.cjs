/* Export the archived catalogue to Markdown, then compile its two quick-look tables for offline use. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const mdFile = path.join(root, 'LifeStorm2-遊戲資料手冊.md');
const output = path.join(root, 'handbook-data.js');
const context = vm.createContext({ window: {} });
for (const file of ['data', 'catalogues', 'enrich', 'world-data', 'media']) {
  vm.runInContext(fs.readFileSync(path.join(root, `${file}.js`), 'utf8'), context, { filename: file });
}
const { LS2: db, LS2WorldData: world, LS2Media: media } = context.window;
const records = new Map(db.records.map(r => [r.id, r]));
const names = id => records.get(id)?.title ?? id;
const clean = value => String(value ?? '未記錄').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '\\|').replace(/\r?\n/g, ' ');
const xy = v => v?.join(', ') ?? '未記錄';
const sr = id => `[${clean(db.sources[id].name)}][s-${id}]`;
const table = (header, rows) => [header, header.map(() => '---'), ...rows].map(row => '| ' + row.map(clean).join(' | ') + ' |').join('\n');
function exportMarkdown() {
  const sword = records.get('long-sword'), dojo = records.get('dojo'), quest = records.get('quest-dojo'), floor = records.get('map-west1');
  const facts = Object.fromEntries(sword.facts);
  const routeRows = db.records.filter(r => r.kind === 'map').map(r => [r.title, `${r.mapId}.dat`, xy(r.entrance), xy(r.exit), r.note ?? r.summary]);
  const ids = db.records.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length);
  let md = `# LifeStorm 2《樂園》遊戲資料手冊

本手冊以 2026 年 11 月 16 日的整理版本為基礎，列出原版遊戲的任務、裝備及地圖資料。該日期並非遊戲版本日期。

**適用範圍：舊版資料，未作現行遊戲實測。**「已對照」指文獻、座標或地形互相對照，不代表實測通行。空白及未記錄不等於可通行、不存在或價格為零。

## 快覽：物品

本章收錄 2026 年 11 月 16 日的資料。後續新增的公會委託、升階任務、勇者支線及賞金系統，請參閱[任務攻略查核](LifeStorm2-任務攻略查核.md)或[任務索引](atlas-preview.html#/quests)。

${table(['條目 ID', '名稱', '攻擊', '舊記價格', '販售記載', '地點 ID'], [[sword.id, sword.title, facts['攻擊'], facts['舊記價格'], sword.summary, sword.related[0]]])}

## 快覽：地圖入口

${table(['地點 ID', '名稱', '主座標（東、南）', '前置條件', '地圖限制', '任務 ID', '路線 ID', '路線名稱', '入口（東、南）', '出口（東、南）'], [[dojo.id, dojo.title, xy(dojo.xy), '完成道場試煉，與冒險師匠交談取得「冒險師匠太鼓判」。回到地面，再由同一入口進地下迷宮。', '道場室內圖未確認；下方路線由地下迷宮 B1 西側開始。', quest.id, floor.map, floor.title, xy(floor.entrance), xy(floor.exit)]])}

長劍參考：${sword.sources.map(sr).join('、')}。道場與路線參考：${[...new Set([...dojo.sources, ...floor.sources, ...quest.sources])].map(sr).join('、')}。

## 新手路線與地圖對照

1. **冒險道場**：隆特尼亞地面 \`400.dat\` 的主落點為 (186, 166)，舊攻略另記 (187, 167) 及 (186, 168)；這些是同一入口區的不同讀數，室內圖號未確認。
2. **地下迷宮**：取得太鼓判後再入同一地面入口。以下出入口均為地圖內東／南值，B1 東側紅線分四段，傳送間隔不可當連續走道。
3. **前往拉蘭**：出初始島北面後，可在赫普蘭葛村支付 500 G 船費，或由古老的洋館走海底隧道。大陸地面出口 (529, 1304) 並非隧道內出口；拉蘭城中心與港口也是兩個落點。
4. **升為冒險者**：往涅爾一帶找黃金魚人，(1185, 814) 只供參考，不是固定刷新格；取得光輝魚鱗，到拉蘭的輪迴之間交給神官。

${table(['路段', '圖號', '入口（東、南）', '出口（東、南）', '備註'], routeRows)}

備份提供底圖，舊攻略提供紅線走法；兩者不可混作現行碰撞資料。大地圖有隆特尼亞（400）和葛利尼亞（1600）；${Object.keys(world.places).length} 張是主座標周邊地面局部圖，不是室內地圖。黑／白之島各有舊區域圖記錄，未加入互動切換；梅洛烏洞窟的樓層原圖未找齊。

## 收錄範圍

本期手冊收錄 ${ids.length} 個唯一條目；現行網站另有新增內容。舊版分頁整合保留 68 筆人工整理記錄，並引入六類武器基本欄位和地點座標。${Object.keys(media.entries).length} 個條目有對應來源配圖，部分共用外觀，不當成獨特造型數量。

${table(['分類', '條目數', '待補'], Object.keys(db.types).map(kind => [db.types[kind].label, db.records.filter(r => r.kind === kind).length, db.gaps[kind]]))}

### 來源表覆蓋

${db.coverage.map(r => `- ${sr(r.id)}：${r.rows} 行 → ${r.ids.length} 個對應條目。已整理：${r.fields}。待補：${r.gap}${r.unlocated?.length ? `；沒有主座標：${r.unlocated.map(o => o.title).join('、')}` : ''}。`).join('\n')}

## 分類條目索引

條目 ID 與網站一致。關聯名稱不等於掉落、販售或任務前置；只有原本記錄了用途的關係才標明用途。原表色階、DC 記錄、未標價與同名不同類武器均保留。
`;
  for (const [kind, type] of Object.entries(db.types)) {
    md += `\n### ${type.label}\n`;
    const group = db.records.filter(r => r.kind === kind);
    for (const r of group.filter(r => r.depth !== 'basic')) {
      const picture = media.entries[r.equipment?.id ?? r.id];
      const links = db.relations[r.id] ?? (r.related?.length ? [['相關條目', r.related]] : []);
      md += `\n#### ${clean(r.title)} · ${r.id}\n\n${db.regions[r.region]} · ${db.statuses[r.status]}${r.area ? ' · ' + clean(r.area) : ''}。 ${clean(r.summary)}\n\n`;
      if (r.aliases?.length) md += `- 別名：${r.aliases.map(clean).join('、')}\n`;
      if (r.xy) md += `- 主座標（東、南）：${xy(r.xy)}\n`;
      for (const v of r.variants ?? []) md += `- 其他讀數：${xy(v.xy)}（${sr(v.source)}）\n`;
      if (r.mapId) md += `- 地圖編號：${r.mapId}.dat；入口：${xy(r.entrance)}；出口：${xy(r.exit)}\n`;
      if (r.equipment) md += `- 原表：${clean(r.equipment.family)}／${clean(r.equipment.tierOriginal)}；${clean(r.equipment.stats)}；${clean(r.equipment.price)}\n`;
      for (const [label,value] of r.facts ?? []) md += `- ${clean(label)}：${clean(value)}\n`;
      if (r.note) md += `- 限制／備註：${clean(r.note)}\n`;
      for (const [label, ids] of links) md += `- ${clean(label)}：${ids.map(id => `${clean(names(id))} (${id})`).join('、')}\n`;
      if (r.sources.length) md += `- 來源：${r.sources.map(sr).join('、')}\n`;
      if (picture) md += `- [原站配圖頁](${picture.page})\n`;
      if (r.steps?.length) md += '\n' + r.steps.map((s,i) => `${i+1}. ${clean(s)}`).join('\n') + '\n';
    }
    const basic = group.filter(r => r.depth === 'basic');
    if (kind === 'place' && basic.length) md += '\n#### 基本地點座標\n\n' + table(['名稱', 'ID', '區域', '主座標（東、南）', '別名', '摘要', '狀態', '來源代碼'], basic.map(r => [r.title,r.id,r.area??db.regions[r.region],xy(r.xy),r.aliases?.join('、')||'—',r.summary,db.statuses[r.status],r.sources.join('、')])) + '\n';
    if (kind === 'item' && basic.length) {
      for (const family of [...new Set(basic.map(r => r.equipment.family))]) {
        md += `\n#### 基本武器表：${family}\n\n` + table(['名稱', 'ID', '原表色階', '原表能力', '原表價格', '來源代碼'], basic.filter(r => r.equipment.family === family).map(r=>[r.title,r.id,r.equipment.tierOriginal,r.equipment.stats,r.equipment.price,r.sources.join('、')])) + '\n';
      }
    }
  }
  md += '\n## 來源索引\n\n' + Object.entries(db.sources).map(([id,s]) => `- **${id}**：${sr(id)} — ${clean(s.note)}`).join('\n') + '\n\n';
  md += Object.entries(db.sources).map(([id,s]) => `[s-${id}]: ${s.url}`).join('\n') + '\n';
  return md;
}

function parseRow(md, title, length) {
  const section = md.split(`\n## ${title}\n\n`)[1];
  assert.ok(section, `找不到 Markdown 區段：${title}`);
  const lines = section.split('\n');
  const header = lines.findIndex(line => line.startsWith('| '));
  assert.ok(header >= 0 && /^\|\s*-{3}/.test(lines[header+1]??''), '缺少表頭：'+title);
  const cells = lines[header+2].trim().slice(1,-1).split(/(?<!\\)\|/).map(x => x.trim().replaceAll('\\|','|').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'));
  assert.equal(cells.length, length, `Markdown 區段欄位數不同：${title}`);
  assert.ok(cells.every(Boolean), `Markdown 區段有空白欄位：${title}`);
  return cells;
}
if (process.argv.includes('--refresh-markdown')) fs.writeFileSync(mdFile, exportMarkdown());
const md = fs.readFileSync(mdFile, 'utf8');
const [itemId, itemName, attack, price, vendorNote, vendorId] = parseRow(md, '快覽：物品', 6);
const [placeId, placeName, coordinate, prerequisite, caution, questId, routeKey, routeName, entrance, exit] = parseRow(md, '快覽：地圖入口', 10);
const item = records.get(itemId), place = records.get(placeId), vendor = records.get(vendorId), area = db.records.find(r=>r.kind==='map'&&r.map===routeKey);
assert.equal(item.title, itemName); assert.ok(item.related.includes(vendorId)); assert.ok(world.places[vendorId]);
assert.equal(place.title, placeName); assert.equal(coordinate, xy(place.xy)); assert.ok(place.related.includes(questId) && place.related.includes(area.id));
assert.equal(area.title, routeName); assert.equal(entrance, xy(area.entrance)); assert.equal(exit, xy(area.exit));
const compiled = '// Generated from the quick-look tables in LifeStorm2-遊戲資料手冊.md.\nwindow.LS2Handbook = ' + JSON.stringify({ item:{id:itemId, attack, price, vendorNote, vendorId, vendorRegion:vendor.region, vendorName:vendor.title}, entrance:{id:placeId, coordinate, prerequisite, caution, questId, routeKey, routeName, entrance, exit} },null,2) + ';\n';
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(output,'utf8'),compiled,'重新執行 node scripts/build-handbook.cjs');
else fs.writeFileSync(output, compiled);
console.log(`Handbook: ${records.size} catalogue records; 2 compiled quick-look tables.`);
