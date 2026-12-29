'use strict';
// Machine-readable full playthrough from the independent model and the frozen routes.
const fs=require('node:fs'),path=require('node:path');
const {model}=require('../verification/oracle.cjs');
const charts=require('../starter/charts.js'),routes=require('../verification/routes.json');
const keys={U:'W',R:'D',D:'S',L:'A'};
const coord=p=>String.fromCharCode(p[1]+65)+(1+p[0]);
function make(){
  const rows=[['chart','step','direction','keyboard','teal','amber','tide_after','anchor_held','undo_enabled','reset_enabled','hint_enabled','pad_visible','won']];
  for(const [i,spec] of charts.entries()){
    const o=model(spec);
    let s=o.start, step=0;
    function log(d,held) {
      const yes=n=>n?'yes':'no',won=o.won(s);
      rows.push([spec.id,step,d||'-',keys[d]||'-',coord(s[0]),coord(s[1]),s[2]?'mirror':'flow',yes(held),yes(step),yes(step),yes(!won),yes(!won),yes(won)]);
    }
    log('');
    for(const d of routes[i].path){
      const r=o.go(s,d);if(r.reason)throw Error('Invalid route '+spec.id);
      s=r.state;step++;log(d,r.hold);
    }
    if(!o.won(s))throw Error('Not docked '+spec.id);
  }
  return rows.map(row=>row.join('\t')).join('\n')+'\n';
}
module.exports={make};
if(require.main===module){
  const data=make();
  fs.writeFileSync(path.join(__dirname,'../verification/steps.tsv'),data);
  console.log('steps.tsv · '+(data.trim().split('\n').length-1)+' states');
}
