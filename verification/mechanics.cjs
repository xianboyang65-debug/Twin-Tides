'use strict';
/* Remove a class of moves from the independent graph and solve what remains.
   A longer path then proves that every optimum uses that class of move. */
const assert=require('node:assert/strict');
const {model,order}=require('./oracle.cjs');
const list=require('../starter/charts.js');
function distanceWithout(chart,marker){
  const game=model(chart),seen=new Set([String(game.start)]),queue=[[game.start,0]];
  for(let head=0;head<queue.length;head++){
    const [s,old]=queue[head];
    for(const dir of order){
      const action=game.go(s,dir);
      if(action.reason)continue;
      const dest=action.state;
      const targets=[0,1].map(k=>{
        if(String(s[k])===String(dest[k]))return 'stop';
        return chart.grid[dest[k][0]][dest[k][1]];
      });
      if(targets.includes(marker))continue;
      if(game.won(dest))return old+1;
      if(!seen.has(String(dest))){
        seen.add(String(dest));queue.push([dest,old+1]);
      }
    }
  }
  return Infinity;
}
console.log('id  par   no solo  no Flow gate  no Mirror gate  no anchor');
const required=[[],['stop'],['stop'],['stop'],['+'],['+','='],['~'],['+','~'],['+','=','~'],['+','=','~'],['+','=','~'],['+','=','~']];
function cell(n,width){return String(n===Infinity?'none':n).padStart(width);}
for(const [i,chart] of list.entries()){
  const dirs=['stop','+','=','~'];
  const distances=dirs.map(m=>distanceWithout(chart,m));
  const row=distances.map((d,j)=>cell(d,[10,14,16,11][j])).join('');
  console.log(cell(i+1,2)+'  '+cell(chart.par,3)+row);
  for(const marker of required[i])assert.ok(distances[dirs.indexOf(marker)]>chart.par,'chart '+chart.id+' feature '+marker);
}
console.log('PASS the mechanics introduced in charts 2 to 12 are required on all shortest routes as specified.');
