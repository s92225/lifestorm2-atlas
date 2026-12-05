'use strict';
// Guide plates: entrances, first jump within 1F, then timed exits from 1F → 2F and 2F → 3F.
// The numbers name the dial illustrations in chronological order; they are not in-game hours.
(() => {
 const dial=[
  ['天色泛白','#78817f','#faf7f2'],['太陽剛從右側露出','#eee9f3','#faf7f2','sun',42],
  ['太陽在右','#eee9f3','#faf7f2','sun',31],['太陽在中央','#eceaf0','#f4f6e8','sun',22],
  ['太陽在左','#f3eecc','#d6e8db','sun',15],['太陽快從左側消失','#f1d596','#c9ded3','sun',4],
  ['日光轉金','#d0e0ce','#e4b86d'],['金色與暗色交界','#d7b466','#3d5849'],
  ['月亮剛從右側露出','#c19a49','#152c50','moon',43],['月亮在右','#3d513f','#14223e','moon',35],
  ['月亮偏右','#152438','#102245','moon',29],['月亮在中央','#151b35','#183052','moon',22],
  ['月亮在左','#171d38','#405d70','moon',14],['月亮快從左側消失','#15223c','#b8c6c9','moon',4],
  ['夜色泛白','#344b59','#edf0ee']
 ].map(([label,start,end,body,x],id)=>({id,label,start,end,body,x}));
 const sites={
  jungle:{name:'叢林地帶',xy:[1156,1263]},
  village:{name:'無人之村',xy:[1126,615]},
  island:{name:'魔女之島',xy:[540,533]},
  snow:{name:'雪原地帶',xy:[396,694]}
 };
 const entrances=[['jungle',0,3],['village',3,7],['island',7,11],['snow',11,0]];
 // The eight columns are shown in the same order as the first-floor plate.
 const columns=[2,4,5,7,9,11,13,0];
 const first=[
  [[26,23],[[9,16],[17,50],[90,16],[83,49],[10,83],[49,17],[90,83],[49,82]]],
  [[35,23],[[90,16],[9,16],[49,17],[17,50],[49,82],[90,83],[83,49],[10,83]]],
  [[74,25],[[10,83],[49,17],[17,50],[90,16],[83,49],[9,16],[49,82],[90,83]]],
  [[74,34],[[49,17],[10,83],[9,16],[49,82],[90,83],[83,49],[90,16],[17,50]]],
  [[74,74],[[17,50],[83,49],[90,83],[49,17],[9,16],[49,82],[10,83],[90,16]]],
  [[65,74],[[83,49],[90,83],[49,82],[10,83],[90,16],[17,50],[49,17],[9,16]]],
  [[25,73],[[49,82],[90,16],[83,49],[90,83],[17,50],[10,83],[9,16],[49,17]]],
  [[25,64],[[90,83],[49,82],[10,83],[9,16],[49,17],[90,16],[17,50],[83,49]]]
 ];
 const rooms={
  1:[
   [[10,3],[[2,3],[12,13]]],[[50,4],[[6,7],[0,1]]],[[90,7],[[7,8],[10,11]]],
   [[95,49],[[3,4],[1,2]]],[[90,94],[[4,5],[9,10]]],[[50,94],[[2,3],[11,12]]],
   [[10,94],[[8,9],[13,14]]],[[5,49],[[5,6],[14,0]]]
  ],
  2:[
   [[30,2],[[2,3],[8,9],[12,13]]],[[57,29],[[3,4],[7,8],[1,2]]],
   [[30,56],[[5,6],[9,11],[14,0]]],[[3,29],[[4,5],[11,12],[0,1]]]
  ]
 };
 // Reference footprints traced from the old floor maps. Bounds are [x,y,width,height]
 // in map cells; sharing a footprint does not assert a walkable route to its gate.
 const roomAreas={
  1:[
   [[10,3],[0,0,20,20],[9,16]],[[50,4],[40,0,20,20],[49,17]],[[90,7],[80,0,20,20],[90,16]],
   [[95,49],[80,40,20,20],[83,49]],[[90,94],[80,80,20,20],[90,83]],[[50,94],[40,80,20,20],[49,82]],
   [[10,94],[0,80,20,20],[10,83]],[[5,49],[0,40,21,20],[17,50]]
  ],
  2:[
   [[30,2],[20,0,20,9]],[[57,29],[49,20,11,19]],
   [[30,56],[20,51,20,9]],[[3,29],[0,20,11,19]]
  ]
 };
 const within=(t,from,to)=>from<to?t>=from&&t<=to:t>=from||t<=to;
 const firstTarget=(targets,t)=>targets[columns.indexOf(t)]??null;
 const roomTiming=(times,t)=>times.some(([a,b])=>t!==a&&t!==b&&within(t,a,b))?'within':
  times.some(([a,b])=>t===a||t===b)?'boundary':'closed';
 const nextRoomWindow=(times,t)=>{
  const wait=([a])=>(a-t+dial.length)%dial.length;
  return times.reduce((next,window)=>wait(window)<wait(next)?window:next);
 };
 window.LS2CastleClock={dial,sites,entrances,columns,first,rooms,roomAreas,within,firstTarget,roomTiming,nextRoomWindow};
})();
