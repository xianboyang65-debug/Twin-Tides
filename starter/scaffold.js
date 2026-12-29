/* Temporary chart inspector. Replace or extend it for the player interface. */
(function(){
  'use strict';
  const E=window.Tide, list=window.Charts;
  const $=k=>document.getElementById(k), menu=$('level'), g=$('board').getContext('2d');
  let chart,run;
  list.forEach(spec=>menu.append(new Option(spec.id+' · '+spec.title[0]+' / '+spec.title[1],String(spec.id-1))));
  function draw(msg){
    const {n,cells,goalA,goalB}=chart, current=run.current(), z=700/n;
    g.fillStyle='#0d374a';g.fillRect(0,0,700,700);
    g.textAlign='center';g.textBaseline='middle';
    function label(i,text,color,offset=0){
      g.fillStyle=color;g.font='bold '+(z*.33)+'px sans-serif';
      g.fillText(text,(i%n+.5+offset)*z,(Math.floor(i/n)+.5)*z);
    }
    for(let i=0;i<cells.length;i++){
      const x=(i%n)*z,y=Math.floor(i/n)*z;
      if(cells[i]==='#'){g.fillStyle='#5d787a';g.fillRect(x+5,y+5,z-10,z-10);}
      const icon={'+':'⇉','=':'⇄','~':'⚓'}[cells[i]];
      if(icon)label(i,icon,'#d8c893',-.23);
      g.strokeStyle='#427184';g.strokeRect(x,y,z,z);
    }
    label(goalA,'a','#73e8d9',-.20);label(goalB,'b','#ffab65',-.20);
    label(current.a,'A','#73e8d9',.14);label(current.b,'B','#ffab65',.14);
    $('status').textContent=(current.t?'镜潮':'顺潮')+' · '+run.steps()+' 步 · '+msg;
  }
  function open(){
    chart=E.parse(list[Number(menu.value)]);
    run=E.voyage(chart);draw('可尝试方向键。未实现的行为会显示 TODO。');
  }
  function input(key){
    try{
      if(key==='undo'){run.undo();draw('撤回');}
      else if(key==='reset'){run.reset();draw('重航');}
      else if(key==='hint')draw('建议 '+(run.route()?.slice(0,1)||'—'));
      else { const result=run.move(key);draw(run.won()?'已通航':result.reason||key); }
    }catch(err){draw(err.message);}
  }
  menu.addEventListener('change',open);
  for(const b of document.querySelectorAll('button'))b.addEventListener('click',()=>input(b.dataset.dir||b.id));
  window.addEventListener('keydown',e=>{
    const direction=E.keyDirection(e.key);
    if(direction&&e.target!==menu){e.preventDefault();input(direction);}
  });
  open();
}());
