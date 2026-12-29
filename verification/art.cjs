'use strict';
/* A structural canvas audit, NOT a browser or pixel-comparison test. */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const E=require('../reference/core.js'), Sea=require('../reference/sea.js'), charts=require('../reference/charts.js');
const routes=require('./routes.json');
const {pack}=require('../tools/pack.cjs');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const page=read('reference/index.html'), edition=read('Twin-Tides.html');
assert.equal(edition,pack(),'single-file edition must match source, run tools/pack.cjs');
assert.equal(read('starter/charts.js'),read('reference/charts.js'));
assert.ok(!/<(?:img|audio|video|iframe|object|embed)\b|<script\s+src=|@import\s|\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/i.test(edition));
assert.ok(!/url\(\s*['"]?https?:|(?:src|href)=['"]https?:/i.test(edition));
const ids=Array.from(page.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'duplicate ids');
for(const id of Array.from(read('reference/helm.js').matchAll(/\$\('([^']+)'\)/g),m=>m[1]))assert.ok(ids.includes(id),'unresolved id: '+id);
for(const symbol of Array.from(page.matchAll(/href="#([^"]+)"/g),m=>m[1]))assert.ok(ids.includes(symbol),'missing symbol: '+symbol);
console.log('PASS assets · source matches offline edition, same charts, local resources, known element references');
let calls=0,frames=0;
const gradient=(...args)=>{
  coords(...args);
  return {addColorStop(v,color){assert.ok(v>=0&&v<=1);assert.ok(typeof color==='string'&&color.length>0);}};
};
function coords(...args){calls++;for(const n of args)assert.ok(Number.isFinite(n),'non-finite brush parameter');}
const brush={
  depth:0,save(){this.depth++;},restore(){assert.ok(this.depth>0);this.depth--;},
  createLinearGradient:gradient,createRadialGradient:gradient,
  arc(x,y,r,a,b){assert.ok(r>=0);coords(x,y,r,a,b);},
  ellipse(x,y,rx,ry,a,b,c){assert.ok(rx>=0&&ry>=0);coords(x,y,rx,ry,a,b,c);},
  fillText(s,x,y){assert.ok(typeof s==='string');coords(x,y);}
};
for(const m of ['moveTo','lineTo','quadraticCurveTo','closePath','beginPath','fill','stroke','clip','scale','rotate','translate','fillRect','rect','strokeRect'])brush[m]=coords;
function paint(chart,state,o={}){
  const frame={s:state,sec:2.53,move:null,impact:null,preview:null,hint:false,finishPulse:null,...o};
  Sea.live(brush,chart,512,frame);
  assert.equal(brush.depth,0);frames++;
}
for(const [i,spec] of charts.entries()){
  const c=E.parse(spec);
  for(const lettered of [false,true]){
    Sea.background(brush,c,i+1,lettered);assert.equal(brush.depth,0);
  }
  for(let cell=0;cell<c.cells.length;cell++){
    const [x,y]=Sea.center(c,cell);
    const [u,v]=Sea.world(c,x/Sea.span(c),y/Sea.span(c));
    assert.equal(Math.floor(v)*c.n+Math.floor(u),cell);
  }
  let s=c.starts;
  for(const d of routes[i].path){
    for(const k of E.DIRS){
      const test=E.sail(c,s,k);
      paint(c,s,{preview:test,hint:true,impact:test.reason?{progress:.31}:null});
    }
    const r=E.sail(c,s,d);
    paint(c,r.next,{move:{prev:s,progress:.5}});
    s=r.next;
  }
  assert.ok(E.done(c,s));paint(c,s,{finishPulse:.45});paint(c,s);
}
console.log('PASS canvas protocol · '+charts.length+' charts, '+frames+' dynamic frames, '+calls+' calls checked, balanced save/restore');
console.log('SCOPE checks drawing arguments and sizing math. Use PLAYTEST.md for browser rendering, input and accessibility.');
