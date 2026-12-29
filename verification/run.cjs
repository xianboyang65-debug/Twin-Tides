/* Independent game acceptance suite. No network, dependency install or browser. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const {model,moves,order}=require('./oracle.cjs');
const routes=require('./routes.json');
const canonical=require('../starter/charts.js');
const target=path.resolve(process.argv[2]||path.join(__dirname,'../reference'));
const E=require(path.join(target,'core.js'));
const charts=require(path.join(target,'charts.js'));
let groups=0, probe=0, checked=0;
const counts={moved:0,blocked:0,clash:0,swap:0,won:0,anchor:0};
function test(name,fn){
  try { fn(); } catch (err) {
    // A blank scaffold is a deliberate negative control. Keep a real non-zero exit
    // without including the tester's absolute home directory in its output.
    if (/^TODO · /.test(err.message)) {
      console.error('INCOMPLETE '+name+' | '+err.message);
      process.exit(1);
    }
    throw err;
  }
  groups++;console.log('PASS '+String(groups).padStart(2,'0')+'  '+name);
}
const make=(rows,tide=0)=>({grid:rows,tide});
const board=(rows,tide=0)=>E.parse(make(rows,tide));
const pack=s=>[s.a,s.b,s.t];
const flat=(n,s)=>[s[0][0]*n+s[0][1],s[1][0]*n+s[1][1],+s[2]];
function follow(model,solution){
  assert.equal(typeof solution,'string');
  let s=model.start;
  for(const k of solution){
    assert.ok(order.includes(k),'command outside U R D L');
    const a=model.go(s,k);
    assert.equal(a.reason,'','route contains a cancelled move');
    s=a.state;
  }
  assert.ok(model.won(s),'route does not dock both boats');
}
function assertChart(spec,official){
  const c=E.parse(spec), n=spec.grid.length, o=model(spec);
  assert.equal(c.n,n);
  assert.deepEqual(pack(c.starts),flat(n,o.start));
  const expected=o.analyse((state,k,truth)=>{
    const coords=flat(n,state);
    const s=Object.freeze({a:coords[0],b:coords[1],t:coords[2]});
    const r=E.sail(c,s,k);
    const context='chart '+(spec.id||'probe')+' @ '+coords.join('/')+' + '+k;
    assert.deepEqual(pack(r.next),flat(n,truth.state),context+' destination');
    assert.equal(r.reason,truth.reason,context+' reason');
    assert.equal(r.hold,truth.hold,context+' anchor');
    assert.equal(E.done(c,s),o.won(state),context+' dock');
    if(official){
      checked++;
      counts[truth.reason||'moved']++;
      if(truth.hold)counts.anchor++;
    }else probe++;
  });
  const route=E.shortest(c,c.starts);
  if(expected.path===null)assert.equal(route,null,'unreachable goal');
  else {
    assert.equal(typeof route,'string');assert.equal(route.length,expected.path.length,'minimum length');
    follow(o,route);
  }
  return expected;
}
test('12 canonical bilingual charts and required rule functions',()=>{
  for(const method of ['parse','sail','done','shortest','voyage','rating','progress','keyDirection','gesture','nearCell']){
    assert.equal(typeof E[method],'function','missing '+method);
  }
  assert.equal(charts.length,12);assert.equal(routes.length,12);
  assert.deepEqual(charts,canonical);
  assert.equal(new Set(charts.map(c=>c.grid.join('/'))).size,12);
  for(const [i,spec] of charts.entries()){
    assert.equal(spec.id,i+1);assert.ok(spec.title[0]&&spec.title[1]&&spec.tip[0]&&spec.tip[1]);
    assert.equal(spec.grid.filter(x=>x.length!==spec.grid.length).length,0);
    for(const k of 'ABab')assert.equal(spec.grid.join('').split(k).length,2);
  }
});
test('invalid charts and unknown commands fail visibly',()=>{
  for(const spec of [make(['A.B',,'a.b']), make(['A.B','...','a.b','...']), make(['ABC','...','a.b']),make(['ABB','..','a.b']),make(['A.B','...','a.a']),make(['A.B','...','a.b'],9)]){
    assert.throws(()=>E.parse(spec));
  }
  const c=E.parse(charts[0]);
  assert.throws(()=>E.sail(c,c.starts,'?'));
});
test('Flow permits following into a vacated cell, never into a stationary boat',()=>{
  const c=board(['AB..','##..','....','a..b']);
  const run=E.voyage(c);
  assert.equal(run.forecast('L').reason,'clash');
  assert.equal(run.move('U').reason,'blocked');
  assert.equal(run.move('L').reason,'clash');
  assert.equal(run.steps(),0);assert.deepEqual(pack(run.current()),[0,1,0]);
  assert.ok(!run.undo());
  assert.deepEqual(pack(run.move('R').next),[1,2,1]);
  assert.equal(run.steps(),1);
  assert.equal(run.move('R').reason,'swap');
  assert.equal(run.steps(),1);
  assert.ok(run.undo());assert.equal(run.steps(),0);
});
test('Mirror clashes and cancelled anchor entries cost nothing',()=>{
  for(const f of ['.','~']){
    const c=board(['A'+f+'B','...','a.b'],1);
    const r=E.sail(c,c.starts,'R');
    assert.equal(r.reason,'clash');assert.equal(r.hold,false);
    assert.deepEqual(pack(r.next),[0,2,1]);
    assert.equal(E.sail(c,c.starts,'L').reason,'blocked');
  }
});
test('gates check the original tide and allow a boat to wait on or leave a closed gate',()=>{
  const a=E.voyage(board(['A+..','B#..','..=.','a..b']));
  assert.deepEqual(pack(a.move('R').next),[1,4,1]);
  assert.deepEqual(pack(a.move('L').next),[0,4,0]);
  const map=['A=..','B#..','..+.','a..b'];
  const b=E.voyage(board(map));
  assert.equal(b.move('R').reason,'blocked');
  const c=E.voyage(board(map,1));
  assert.deepEqual(pack(c.move('R').next),[1,4,0]);
  assert.deepEqual(pack(c.move('D').next),[1,8,1]);
  assert.ok(c.undo());assert.deepEqual(pack(c.current()),[1,4,0]);
});
test('one or two anchor entries hold the tide once, staying on one does not',()=>{
  const a=E.voyage(board(['A~..','B#..','...#','a..b']));
  assert.ok(a.move('R').hold);
  assert.deepEqual(pack(a.current()),[1,4,0]);
  assert.equal(a.move('D').hold,false);
  assert.deepEqual(pack(a.current()),[1,8,1]);
  const b=E.voyage(board(['A~..','B~..','....','a..b']));
  assert.ok(b.move('R').hold);assert.equal(b.current().t,0);
  assert.equal(b.move('L').hold,false);assert.equal(b.current().t,1);
});
test('only simultaneous matching docks win; a won position is stable and undoable',()=>{
  const c=board(['Aa.','Bb.','...']);
  assert.equal(E.done(c,{a:1,b:3,t:1}),false);
  assert.equal(E.done(c,{a:4,b:1,t:0}),false);
  const r=E.voyage(c);
  r.move('R');assert.equal(r.won(),true);assert.equal(r.route(),'');
  assert.equal(r.move('D').reason,'won');
  assert.equal(r.steps(),1);assert.ok(r.undo());assert.equal(r.won(),false);
  assert.equal(r.route(),'R');
  assert.equal(E.voyage(board(['A#B','###','a#b'])).route(),null);
});
let sumStates=0;
for(const [i,spec] of charts.entries()){
  test('chart '+String(i+1).padStart(2,'0')+' · '+spec.title[1]+' · independent full graph, shortest path, undo and replay',()=>{
    const report=assertChart(spec,true), receipt=routes[i];
    assert.equal(report.noExit,0);
    assert.equal(report.path.length,spec.par);
    assert.deepEqual({id:i+1,...report},receipt);
    sumStates+=report.states;
    const c=E.parse(spec), run=E.voyage(c), chain=[pack(c.starts)];
    for(const [j,d] of [...receipt.path].entries()){
      const before=pack(run.current());
      const forward=run.forecast(d);
      assert.deepEqual(pack(run.current()),before);assert.equal(run.steps(),j);
      assert.equal(forward.reason,'');
      const changed=run.move(d);
      assert.equal(changed.reason,'');assert.deepEqual(pack(changed.next),pack(forward.next));
      assert.equal(run.steps(),j+1);chain.push(pack(run.current()));
      assert.equal(run.won(),j===receipt.path.length-1);
      if(j===Math.floor(spec.par/2)){
        const plan=run.route();
        assert.equal(plan.length,spec.par-j-1);
        let at=run.current();
        for(const step of plan){
          const move=E.sail(c,at,step);assert.equal(move.reason,'');at=move.next;
        }
        assert.equal(E.done(c,at),true);
        assert.deepEqual(pack(run.current()),chain[j+1]);
      }
    }
    for(let j=spec.par;j>0;j--){
      assert.ok(run.undo());assert.equal(run.steps(),j-1);
      assert.deepEqual(pack(run.current()),chain[j-1]);
    }
    assert.ok(!run.undo());run.move(receipt.path[0]);run.reset();
    assert.equal(run.steps(),0);assert.deepEqual(pack(run.current()),chain[0]);
    console.log('        '+report.states+' states · '+report.edges+' commands · par '+spec.par+' · '+report.ways+' optimal route(s) · no trapped states');
  });
}
test('generated synthetic layouts and mirror variants disallow a fixed answer table',()=>{
  let seed=20261226;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let turn=0;turn<18;turn++){
    const n=3+turn%3, bag=Array.from({length:n*n},(_,j)=>j);
    const field=bag.map(()=>'.');
    for(const item of 'ABab+#=~'){
      const [i]=bag.splice(Math.floor(random()*bag.length),1);field[i]=item;
    }
    for(const i of bag)if(random()<.18)field[i]='#';
    const spec=make(Array.from({length:n},(_,r)=>field.slice(r*n,r*n+n).join('')),turn%2);
    assertChart(spec,false);
  }
});
test('keyboard, tap and swipe agree in chart coordinates',()=>{
  for(const [i,d] of order.entries()){
    for(const k of [['ArrowUp','w','W'],['ArrowRight','d','D'],['ArrowDown','s','S'],['ArrowLeft','a','A']][i])assert.equal(E.keyDirection(k),d);
    const [y,x]=moves[d];assert.equal(E.gesture(.52*x,.52*y),d);
  }
  assert.equal(E.gesture(.299,0),null);
  assert.equal(E.gesture(.30,0),'R');
  assert.equal(E.gesture(.84,-1),'U');
  assert.equal(E.gesture(.841,-1),null);
  assert.equal(E.gesture(.03,.03),null);assert.equal(E.gesture(.58,.58),null);
  for(const k of ['Escape','h','F1','Home','constructor','__proto__'])assert.equal(E.keyDirection(k),null);
  const c=E.parse(charts[0]);
  assert.equal(E.nearCell(c,c.starts,2.5,1.4),'R');assert.equal(E.nearCell(c,c.starts,1.1,0.1),'U');
  for(const [x,y] of [[1.8,1.9],[2,2],[8,2],[-.2,1],[4,4]])assert.equal(E.nearCell(c,c.starts,x,y),null);
});
test('stars and saved progress resist invalid values, gaps and bad JSON',()=>{
  assert.deepEqual([null,2,3,4,5,6,13].map(n=>E.rating(3,n)),[0,0,3,2,2,1,1]);
  for (const [par,spent] of [[0,0],[-1,3],[3,2.5],[3,'3'],[NaN,4],[3,Infinity],[3,Number.MAX_SAFE_INTEGER+1]]) {
    assert.equal(E.rating(par,spent),0);
  }
  const pars=charts.map(c=>c.par);
  const input=[3,9,null,9];
  const result=E.progress(JSON.stringify({v:1,best:input}),pars);
  assert.deepEqual(result,[3,9,...new Array(10).fill(null)]);
  for(const bad of ['','{','null','false','{}','{"v":1,"best":[2,4]}','{"v":1,"best":["3"]}','{"v":4,"best":[3]}'])assert.deepEqual(E.progress(bad,pars),pars.map(()=>null));
});
test('exhaustive counters cover every rule family',()=>{
  assert.equal(checked,4*sumStates);
  for(const n of Object.values(counts))assert.ok(n>0);
});
console.log('RESULT  '+groups+' groups passed · '+sumStates+' reachable states · '+checked+' official and '+probe+' generated state/command checks');
console.log('Official transition breakdown (anchor is a subset of moved): '+JSON.stringify(counts));
