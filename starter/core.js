/* Starting point. This file intentionally does not solve the puzzle. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.Tide=api;
}(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const DIRS=['U','R','D','L'];
  const V={U:[0,-1],R:[1,0],D:[0,1],L:[-1,0]};
  const OPP={U:'D',R:'L',D:'U',L:'R'};
  function parse(spec){
    const n=Array.isArray(spec.grid)?spec.grid.length:0;
    if(n<3||n>9||![...spec.grid].every(row=>typeof row==='string'&&row.length===n&&/^[ABab.#~=+]+$/.test(row)))throw Error('Invalid chart');
    if(![0,1].includes(spec.tide))throw Error('Invalid tide');
    const flat=spec.grid.join('');
    for(const symbol of 'ABab')if(flat.indexOf(symbol)===-1||flat.indexOf(symbol)!==flat.lastIndexOf(symbol))throw Error('Invalid marker');
    return {n,cells:flat.replace(/[ABab]/g,'.'),starts:{a:flat.indexOf('A'),b:flat.indexOf('B'),t:spec.tide},goalA:flat.indexOf('a'),goalB:flat.indexOf('b')};
  }
  function todo(fn){throw Error('TODO · '+fn);}
  function sail(chart,state,direction){
    // Return {next,reason,hold}. Compute both proposals BEFORE changing either boat.
    return todo('sail');
  }
  function done(chart,state){return todo('done');}
  function shortest(chart,state){return todo('shortest');}
  function voyage(chart){
    const history=[chart.starts];
    const current=()=>history[history.length-1];
    return {
      chart,current,steps:()=>history.length-1,
      forecast:d=>sail(chart,current(),d),
      move(d){return todo('move');},
      undo(){return todo('undo');},
      reset(){history.length=1;},
      route:()=>shortest(chart,current()),
      won:()=>done(chart,current())
    };
  }
  function keyDirection(k){
    const source=String(k).toLowerCase();
    const idx=['arrowup','arrowright','arrowdown','arrowleft','w','d','s','a'].indexOf(source);
    return idx<0?null:DIRS[idx%4];
  }
  function gesture(dx,dy){return todo('gesture');}
  function nearCell(chart,state,x,y){return todo('nearCell');}
  function rating(par,spent){return todo('rating');}
  function progress(raw,pars){return todo('progress');}
  return {DIRS,V,OPP,parse,sail,done,shortest,voyage,keyDirection,gesture,nearCell,rating,progress};
}));
