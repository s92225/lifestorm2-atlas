/* Source: Spirit Alliance, 時空城之謎. The nine rows follow t01.gif–t09.gif.
 * N/E/S/W are the guide's directions, not projected walk coordinates.
 * Missing values stay null; the source does not assign clock hours.
 */
window.LS2TimeCastle = {
  source:'https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/task.html',
  directions:'https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/images3/direction.gif',
  clockNotes:'https://forum.omega.idv.tw/viewthread.php?page=1&threadid=4432',
  entrances:{
    snow:{name:'雪原',xy:[396,694]},jungle:{name:'叢林',xy:[1156,1263]},
    village:{name:'無人小村',xy:[1126,615]},island:{name:'魔女之島',xy:[540,533]}
  },
  // id, visual description, entrance, 角, 刃, 鬼與魔 origin/lamp, 夢幻 wall/portal, 命珠 wall/portal
  phases:[
    ['t01','月在中央','snow','E','S',['blade','blue'],['W','N'],['W','W']],
    ['t02','月在左邊','snow','E',null,['horn','blue'],['W','S'],null],
    ['t03','藍白交界','snow',null,'E',['blade','red'],['N','E'],null],
    ['t04','天色泛白','jungle','S',null,['horn','red'],['N','N'],['N','W']],
    ['t05','太陽在右','jungle',null,'S',['blade','blue'],['E','S'],['E','N']],
    ['t06','太陽在左','village',null,'N',['blade','red'],['E','N'],null],
    ['t07','金黃天色','island','S',null,['horn','red'],['S','S'],['S','E']],
    ['t08','黃昏近月','island','S',null,['horn','blue'],['S','S'],null],
    ['t09','月在右邊','island',null,'E',['blade','red'],['W','W'],null]
  ].map(([id,label,entrance,horn,blade,ghost,dream,pearl])=>({id,label,entrance,horn,blade,ghost,dream,pearl}))
};
