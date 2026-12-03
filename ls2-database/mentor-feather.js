'use strict';
(() => {
 const {itinerary}=window.LS2MentorGuide;
 const hubs={
  laran:{name:'拉蘭城',href:'#/maps?region=grenia&focus=laran'},
  soniel:{name:'索尼爾城',href:'#/maps?region=grenia&focus=wind-grenia-777-553'}
 };
 const budget=value=>[0,1,2].includes(value)?value:2;
 // Rank only documented transport bottlenecks. These are trip counts, not a distance or time estimate.
 function route(goal,arrival,feathers){
  const legs=itinerary(goal,arrival),candidates=[];
  const add=(p,to,ships,tunnels,replaces,explain)=>candidates.push({p,hub:hubs[to],ships,tunnels,replaces,explain});
  legs.forEach(([,ids,key],p)=>{
   const next=legs[p+1]?.[2];
   if(!next)return;
   if(key==='island'&&goal!=='ferry'){
    const north=['port','forest','desert'].includes(next);
    add(p,north?'soniel':'laran',1,0,'初始島返回拉蘭的渡船',
     '去程必須由拉蘭港搭船，並先在船上拜訪福特希摩；不能改用大迷路傳送上島。');
   }
   if(key==='desert'){
    const south=['city','east','island'].includes(next)||(next==='west'&&goal!=='sight');
    add(p,south?'laran':'soniel',south?2:1,0,south?'沙漠港返回索尼爾及轉往拉蘭的渡船':'沙漠港返回索尼爾的渡船',
     '先完成本段所有導師，再用羽毛離開沙漠。');
   }
   if(key==='forest'&&ids.at(-1)==='ice'&&next==='desert'){
    add(p,'soniel',0,1,'由冰原走魯伊涅地下道的回程',
     '抵達索尼爾後，仍須乘沙漠航線前往卡達爾雅那港。');
   }
  });
  const ranked=candidates.toSorted((a,b)=>b.ships-a.ships||b.tunnels-a.tunnels||a.p-b.p);
  const chosen=ranked.slice(0,budget(feathers)).sort((a,b)=>a.p-b.p);
  // A return feather replaces only the crossing, never the required mentor visit.
  for(const {p} of chosen){
   const [label,ids,key]=legs[p];
   if(key==='island')legs[p]=[label,['ferry',...ids.filter(id=>id!=='ferry')],key];
  }
  const name=c=>({...c,from:legs[c.p][2],to:legs[c.p+1][2],after:legs[c.p][1].at(-1),before:legs[c.p+1][1][0]});
  const actions=chosen.map(name);
  const last=chosen.at(-1)?.p??-1;
  // Only show a conditional extra use after the last planned use, so it cannot consume a reserved feather.
  const extra=actions.length&&ranked.find(c=>c.p>last&&legs[c.p][2]!=='island');
  return {legs,actions,extra:extra?name(extra):null,ships:actions.reduce((n,a)=>n+a.ships,0),
   tunnels:actions.reduce((n,a)=>n+a.tunnels,0)};
 }
 window.LS2MentorFeather={route,budget};
})();
