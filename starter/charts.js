/* Authored sea charts. The same data ships with the starting point. */
(function(root) {
  'use strict';
  const charts = [
    {"id":1,"title":["启灯湾","First Light"],"tip":["向右起航，把两艘船送到同色灯塔。","Start east. Match both boats to their lights."],"tide":0,"grid":["#..a.",".A..#","..#..",".B..#","#..b."],"par":3},
    {"id":2,"title":["借礁角","Reef Point"],"tip":["靠礁的一船会停下，另一船仍能走。","A reef can hold one boat while the other sails."],"tide":0,"grid":["a..B.",".....",".#b..","A.###","....#"],"par":4},
    {"id":3,"title":["反风岬","Headwind"],"tip":["镜潮开局。橙帆会朝舵令的反向走。","Mirror tide first. Amber sails opposite your order."],"tide":1,"grid":["A##..","...a.",".b...","##..#","#..B."],"par":5},
    {"id":4,"title":["回声岛","Echo Isle"],"tip":["单船到港仍会移动。借海岸让它留在原地。","Docked boats can move. Use the shore as a brake."],"tide":0,"grid":["#...a",".B#.#",".##.#",".#.A.","b...."],"par":7},
    {"id":5,"title":["白昼闸","Day Gate"],"tip":["双箭头是顺潮门，顺潮时才能驶入。","Twin arrows mark a gate. Enter on Flow tide."],"tide":0,"grid":[".a.#b",".....",".+..#",".B#.A","#.#.#"],"par":7},
    {"id":6,"title":["对月峡","Moon Strait"],"tip":["对向箭头是镜潮门。关门不妨碍驶出。","Opposed arrows admit on Mirror. Exit anytime."],"tide":1,"grid":["##....","A..b##","..=.##","#.#..#","...+a#","B....."],"par":9},
    {"id":7,"title":["静水池","Stillwater"],"tip":["驶入带锚浮标，下一步保持当前潮向。","Enter an anchor tile to keep this tide next turn."],"tide":0,"grid":["a...B","#...#","..~A#","b.#..",".###."],"par":7},
    {"id":8,"title":["横帆渡","Crossing"],"tip":["停在浮标上不算驶入，再进才会定潮。","An anchor holds on entry, not while staying put."],"tide":1,"grid":[".##..a",".B#..#",".#.+##",".#.###","..~A..","b....."],"par":11},
    {"id":9,"title":["银线航道","Silver Run"],"tip":["橙帆也能定潮。先看两条船各自的去处。","Amber also triggers anchors. Preview both paths."],"tide":0,"grid":["#A.#.#","##+.b#","...#.#","#..#=.","B~...a","..#..."],"par":12},
    {"id":10,"title":["断潮岸","Broken Coast"],"tip":["两条航路相交时，不能同格或迎面换位。","Boats cannot share a cell or swap places."],"tide":1,"grid":["b..#.A","#.##~#","#+~..#",".=##.#","a#.+..","...B.#"],"par":15},
    {"id":11,"title":["雾中三闸","Three Gates"],"tip":["记下过闸时的潮向，试着借礁改掉节拍。","Watch the gates. Use reefs to change the rhythm."],"tide":0,"grid":["..#...A",".#.#.#.","b+.#=.#","..=.~.#","~####B#",".#.##..",".a...##"],"par":17},
    {"id":12,"title":["尽海之灯","Last Lanterns"],"tip":["两座塔都在西岸。用潮门调开两船的距离。","Both lights are west. Use the gates to space out."],"tide":1,"grid":[".##...#","b.#.#~.",".##A#..",".##+#=.","..~=#..","a+####.","##.B..."],"par":24}
  ];
  for (const c of charts) {
    for(const k of ['title','tip','grid']) Object.freeze(c[k]);
    Object.freeze(c);
  }
  Object.freeze(charts);
  if (typeof module === 'object' && module.exports) module.exports = charts;
  else root.Charts = charts;
}(typeof globalThis === 'object' ? globalThis : this));
