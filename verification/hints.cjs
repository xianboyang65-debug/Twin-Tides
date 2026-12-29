'use strict';
const assert=require('node:assert/strict');
const E=require('../reference/core.js'),charts=require('../reference/charts.js');
const {model,order}=require('./oracle.cjs');
const stats={states:0,wins:0,steps:0,longest:0};
for(const [i,chart] of charts.entries()){
  const o=model(chart),c=E.parse(chart);
  const vertices=[],index=new Map();
  const indexOf=s=>{
    const label=String(s);
    if(!index.has(label)){
      index.set(label,vertices.length);
      vertices.push({s,from:[],distance:Infinity});
    }
    return index.get(label);
  };
  indexOf(o.start);
  for(let j=0;j<vertices.length;j++){
    const node=vertices[j];
    for(const k of order){
      const next=o.go(node.s,k);
      if(next.reason)continue;
      vertices[indexOf(next.state)].from.push(j);
    }
  }
  const queue=[];
  vertices.forEach((v,j)=>{if(o.won(v.s)){queue.push(j);v.distance=0;stats.wins++;}});
  for(let j=0;j<queue.length;j++){
    const node=vertices[queue[j]];
    for(const id of node.from){
      const p=vertices[id];
      if(p.distance===Infinity){p.distance=node.distance+1;queue.push(id);}
    }
  }
  const idx=p=>p[0]*c.n+p[1];
  for(const v of vertices){
    const start=Object.freeze({a:idx(v.s[0]),b:idx(v.s[1]),t:+v.s[2]});
    const found=E.shortest(c,start);
    assert.ok(Number.isFinite(v.distance));assert.equal(found.length,v.distance);
    let s=v.s;
    for(const k of found){
      const action=o.go(s,k);assert.equal(action.reason,'');s=action.state;
    }
    assert.equal(o.won(s),true);
    stats.states++;stats.steps+=found.length;stats.longest=Math.max(stats.longest,found.length);
  }
  console.log(String(i+1).padStart(2,'0')+' · '+vertices.length+' states, max remaining '+Math.max(...vertices.map(v=>v.distance)));
}
console.log('PASS exact hints from all reachable positions · '+JSON.stringify(stats));
