/* Independent executable interpretation. Zero imports from the game.
   Coordinates are row/column arrays, and every edge is recomputed. */
'use strict';
const moves = { U:[-1,0], R:[0,1], D:[1,0], L:[0,-1] };
const order = Object.keys(moves);
const samePoint = (p,q) => p[0] === q[0] && p[1] === q[1];
function locate(g,k) {
  for (const [r,line] of g.entries()) if (line.includes(k)) return [r,line.indexOf(k)];
  throw new Error('chart lacks '+k);
}
function model(chart) {
  const g=chart.grid;
  const start=[locate(g,'A'),locate(g,'B'),Boolean(chart.tide)];
  const blue=locate(g,'a'), amber=locate(g,'b');
  const at=p=>g[p[0]]?.[p[1]];
  const won=s=>samePoint(s[0],blue)&&samePoint(s[1],amber);
  function go(s,k) {
    if (won(s)) return {reason:'won',state:s,hold:false};
    const vector=moves[k];
    if (!vector) throw Error('Unknown direction');
    const open = s[2] ? '.ABab=~' : '.ABab+~';
    let hold=false;
    function shifted(p,sign) {
      const q=[p[0]+sign*vector[0],p[1]+sign*vector[1]];
      if(!open.includes(at(q)))return p;
      if(at(q)==='~')hold=true;
      return q;
    }
    const a=shifted(s[0],1), b=shifted(s[1],s[2]?-1:1);
    let reason='';
    if(samePoint(a,b))reason='clash';
    else if(samePoint(a,s[1])&&samePoint(b,s[0]))reason='swap';
    else if(samePoint(a,s[0])&&samePoint(b,s[1]))reason='blocked';
    return reason? {reason,state:s,hold:false} : {reason,state:[a,b,hold?s[2]:!s[2]],hold};
  }
  function analyse(verify=()=>{}) {
    const vertices=[start], ids=new Map([[String(start),0]]);
    const parent=[null], dist=[0], count=[1], back=[[]], solved=[];
    let edges=0;
    for (let h=0;h<vertices.length;h++) {
      const s=vertices[h];
      if(won(s))solved.push(h);
      for(const k of order){
        const action=go(s,k);
        verify(s,k,action);
        edges++;
        if(action.reason)continue;
        const tag=String(action.state);
        if(!ids.has(tag)){
          ids.set(tag,vertices.length);
          vertices.push(action.state);
          parent.push([h,k]); dist.push(dist[h]+1); count.push(0); back.push([]);
        }
        const j=ids.get(tag);
        if(dist[j]===dist[h]+1)count[j]+=count[h];
        back[j].push(h);
      }
    }
    const viable=new Set(solved);
    for(const j of viable)for(const i of back[j])viable.add(i);
    let path=null, ways=0;
    if(solved.length){
      path='';
      let cursor=solved[0];
      while(parent[cursor]){
        const [p,k]=parent[cursor];
        path=k+path;cursor=p;
      }
      ways=solved.filter(i=>dist[i]===path.length).reduce((n,i)=>n+count[i],0);
    }
    return {path, ways, states:vertices.length, edges, noExit:vertices.length-viable.size};
  }
  return {start,go,won,analyse};
}
module.exports={model,moves,order};
