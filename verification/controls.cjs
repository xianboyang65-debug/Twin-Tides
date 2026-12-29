'use strict';
/* Small, in-memory protocol doubles. No browser process, OS input or network.
   Use PLAYTEST.md for real pointer capture, sizing, fonts and modal focus. */
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const charts=require('../reference/charts.js'), rules=require('../reference/core.js'), sea=require('../reference/sea.js');
const routes=require('./routes.json');
const read=f=>fs.readFileSync(path.join(__dirname,'../reference',f),'utf8');
const markup=read('index.html'), script=read('helm.js');
const noop=()=>{};
const pen=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(g,k)=>k in g?g[k]:noop});
function boot(storage){
  let doc;
  class Element {
    constructor(name='div'){
      this.tagName=name.toUpperCase();this.dataset={};this.children=[];this.textContent='';this.attributes={};
      this.className='';this.events=new Map();this.hidden=false;this.open=false;this.disabled=false;
      this.classList={add:k=>this.className+=' '+k,toggle:noop};
    }
    getContext(){return pen;}
    getBoundingClientRect(){
      const size=this.tagName==='CANVAS'?360:48;
      return {left:0,top:0,width:size,height:size,right:size,bottom:size};
    }
    setPointerCapture(){}
    setAttribute(k,v){this.attributes[k]=v;}
    append(...v){this.children.push(...v);}
    replaceChildren(...v){this.children=v;}
    focus(){doc.activeElement=this;}
    showModal(){this.open=true;}
    close(){this.open=false;}
    querySelector(s){
      for(const child of this.children){
        if(!(child instanceof Element))continue;
        if(s==='[aria-current]'&&child.attributes['aria-current'])return child;
        if(s==='.primary'&&child.className==='primary')return child;
        const nested=child.querySelector(s);if(nested)return nested;
      }
      return null;
    }
    addEventListener(k,f){this.events.set(k,[...(this.events.get(k)||[]),f]);}
    send(type,other={}){
      if(type==='click'&&this.disabled)return;
      const e={target:this,preventDefault:noop,detail:0,ctrlKey:false,altKey:false,metaKey:false,isPrimary:true,button:0,pointerId:1,pointerType:'touch',clientX:20,clientY:20,...other};
      for(const f of this.events.get(type)||[])f(e);
    }
  }
  const nodes={},labels={},helm={};
  for(const m of markup.matchAll(/<([a-zA-Z0-9]+)\b([^>]*)>/g)){
    const el=new Element(m[1]);
    for(const [,name,value] of m[2].matchAll(/\b(id|data-t|data-d)="([^"]+)"/g)){
      if(name==='id')nodes[value]=el;
      if(name==='data-t'){el.dataset.t=value;labels[value]=el;}
      if(name==='data-d'){el.dataset.d=value;helm[value]=el;}
    }
  }
  doc=new Element('document');
  Object.assign(doc,{
    documentElement:{},body:new Element('body'),hidden:false,
    getElementById:k=>nodes[k],
    querySelectorAll:s=>s==='[data-d]'?Object.values(helm):s==='[data-t]'?Object.values(labels):[],
    querySelector:s=>s==='[data-t="steps"]'?labels.steps:null,
    createElement:name=>new Element(name),createElementNS:(_,name)=>new Element(name)
  });
  doc.activeElement=doc.body;
  const win=new Element('window');
  Object.assign(win,{Tide:rules,Charts:charts,Sea:sea,matchMedia:()=>({matches:true}),devicePixelRatio:2});
  const jobs=new Map();let id=0;
  const later=f=>{jobs.set(++id,f);return id;};
  vm.runInNewContext(script,{window:win,document:doc,localStorage:storage,performance:{now:()=>1},setTimeout:later,clearTimeout:id=>jobs.delete(id),requestAnimationFrame:noop},{filename:'helm.js'});
  const key=(k,extra)=>win.send('keydown',{key:k,target:doc.body,...extra});
  const timers=()=>{for(const [n,f] of [...jobs]){jobs.delete(n);f();}};
  return {nodes,helm,key,timers,labels};
}
const matrix=fs.readFileSync(path.join(__dirname,'steps.tsv'),'utf8');
assert.equal(matrix,require('../tools/trajectories.cjs').make());
const [names,...rows]=matrix.trim().split('\n').map(line=>line.split('\t'));
let checked=0;
function checkButtons(i,step,ui){
  const a=rows[checked++];
  const row=Object.fromEntries(names.map((key,j)=>[key,a[j]]));
  assert.equal(row.chart,String(i+1));assert.equal(row.step,String(step));
  assert.equal(Number(ui.steps.textContent),step);
  assert.ok(ui.spoken.textContent.includes('Teal '+row.teal+' →'));
  assert.ok(ui.spoken.textContent.includes('Amber '+row.amber+' →'));
  assert.equal(ui.phase.textContent.toLowerCase(),row.tide_after+' tide');
  for(const [id,from,goal] of [['a',row.teal,'a'],['b',row.amber,'b']]){
    const spec=charts[i], pos=spec.grid.join('').indexOf(goal);
    const end=String.fromCharCode(65+pos%spec.grid.length)+(1+Math.floor(pos/spec.grid.length));
    assert.equal(ui['reading-'+id].textContent,from+(from===end?' ✓':' → '+end));
  }
  for(const k of ['undo','reset','hint'])assert.equal(!ui[k].disabled,row[k+'_enabled']==='yes');
  assert.equal(!ui.pad.hidden,row.pad_visible==='yes');
  assert.equal(!ui.arrived.hidden,row.won==='yes');
}
const slots=new Map();
const store={getItem:k=>slots.get(k),setItem:(k,v)=>slots.set(k,v)};
const {nodes:n,helm:b,key,timers,labels}=boot(store);
assert.equal(n.chartname.textContent,charts[0].title[0]);
const count=()=>Number(n.steps.textContent);
assert.equal(count(),0);assert.ok(n.undo.disabled);
key('R',{ctrlKey:true});key('d',{repeat:true});assert.equal(count(),0);
n.lang.send('click');key('ArrowRight');
assert.equal(count(),1);assert.equal(labels.steps.textContent,'Move');
assert.ok(n.spoken.textContent.includes('1 move'));assert.ok(!n.spoken.textContent.includes('1 Moves'));
key('z');assert.equal(count(),0);
key('h');assert.ok(n.tip.textContent.includes('3'));
key('r');assert.equal(count(),0);
key('m');assert.ok(n.modal.open);key('d');assert.equal(count(),0);
const cards=n['modal-body'].children[0].children;
assert.equal(cards.length,12);assert.equal(cards.filter(x=>x.disabled).length,11);
n.modal.send('cancel');assert.equal(n.modal.open,false);
n.guide.send('click');assert.ok(n.modal.open);n.close.send('click');assert.ok(!n.modal.open);
for (const ch of ['?','？','/']){
  key(ch,{shiftKey:ch==='/'});
  assert.ok(n.modal.open);n.close.send('click');
}
key('/');assert.ok(!n.modal.open);
console.log('PASS keyboard and labels · one-move singular, repeat suppression, undo, hint, reset, chart lock, modal input blocking');
b.R.send('pointerdown');
b.R.send('pointermove',{clientX:77});
b.R.send('pointerup',{clientX:77});
b.R.send('click',{detail:1,clientX:77});assert.equal(count(),0);
b.R.send('pointerdown');b.R.send('pointerup');b.R.send('click',{detail:1});assert.equal(count(),1);
n.board.send('pointerdown',{clientX:160,clientY:205});
n.board.send('pointermove',{clientX:160,clientY:137});
n.board.send('pointerup',{clientX:160,clientY:137});
assert.equal(count(),2);
const edge=360/sea.span(rules.parse(charts[0]))*100;
const tap={clientX:3.7*edge,clientY:.7*edge};
n.board.send('pointerdown',tap);n.board.send('pointerup',tap);
assert.equal(count(),3);timers();
assert.ok(n.modal.open);assert.equal(n['modal-title'].textContent,'Lights reached');
key('z');assert.ok(!n.modal.open);assert.equal(count(),2);
key('r');assert.equal(count(),0);
console.log('PASS pointer protocol · release outside cancels, no duplicate click, one swipe and one adjacent-cell tap dock both ships, post-win undo');
for(const [i,fixture] of routes.entries()){
  assert.equal(n.chartname.textContent,charts[i].title[1]);
  assert.equal(count(),0);
  checkButtons(i,0,n);
  for(const [j,d] of [...fixture.path].entries()){
    key({U:'w',R:'d',D:'s',L:'a'}[d]);
    checkButtons(i,j+1,n);
  }
  assert.equal(count(),charts[i].par);timers();
  assert.equal(n.modal.open,true);
  assert.equal(n['modal-title'].textContent,i===11?'All lights reached':'Lights reached');
  n['modal-body'].querySelector('.primary').send('click');
}
assert.equal(n.modal.open,true);
assert.ok(n['modal-eyebrow'].textContent.includes('36/36'));
assert.equal(checked,rows.length);
console.log('PASS state matrix · '+checked+' points across positions, tide, counters and buttons');
assert.deepEqual(JSON.parse([...slots.values()][0]).best,charts.map(x=>x.par));
const restored=boot(store);
assert.equal(restored.nodes.chartname.textContent,charts.at(-1).title[1]);
restored.key('m');const listing=restored.nodes['modal-body'].children[0].children;
assert.equal(listing.filter(x=>x.disabled).length,0);
listing[0].send('click');assert.equal(restored.nodes.chartname.textContent,charts[0].title[1]);
console.log('PASS 12-controller replay · all keyboard routes, automatic unlock, 36/36 stars, English restore and replay of chart 1');
const blocked=boot({getItem(){throw Error('denied');},setItem(){throw Error('denied');}});
for(const k of ['d','w','d'])blocked.key(k);
blocked.timers();assert.ok(blocked.nodes.modal.open);assert.ok(blocked.nodes.save.textContent.includes('本页'));
console.log('PASS storage denial · a complete passage still plays without persistent storage');
console.log('SCOPE Node doubles exercise bindings only. They do not replace browser or device play.');
