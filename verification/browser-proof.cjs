'use strict';
// Validate sealed observations against a separately regenerated state table.
// This command never launches a browser. Use live.cjs to create a fresh record.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {input,hash,names,sizes,root}=require('./driver.cjs');
const {solutions}=require('./traverse.cjs');
const charts=require('../starter/charts.js');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const sha=hash(input),bytes=fs.statSync(path.join(root,input)).size;
const regenerated=require('../tools/trajectories.cjs').make();
assert.equal(read('steps.tsv'),regenerated);
const [fields,...matrix]=regenerated.trimEnd().split('\n').map(line=>line.split('\t'));
const rows=matrix.map(v=>Object.fromEntries(fields.map((k,i)=>[k,v[i]])));
assert.equal(rows.length,133);
const log=read('evidence/live.log');
const short=read('browser-proof.txt').trimEnd().split('\n');
const wins=solutions(charts[11]);
assert.equal(wins.length,4);
assert.equal(short.length,12);
assert.ok(log.includes('Offline file entry SHA-256 '+sha));
console.log('Observed release · '+bytes+' bytes · SHA-256 '+sha);
let total=0,inputs=0;
for(const name of names){
  const d=JSON.parse(read('evidence/'+name+'.json'));
  assert.deepEqual([d.format,d.engine,d.sha256,d.bytes],[1,name,sha,bytes]);
  assert.deepEqual(d.stats,{pages:12,external:0,errors:0});
  assert.equal(d.runs.length,2);
  const mark='ENGINE '+name+' '+d.version+' · headless · fresh contexts';
  assert.ok(log.includes(mark));
  const section=log.split(mark)[1].split('\nENGINE ')[0];
  for(const test of ['starter','T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12','touch emulation','responsive','motion enabled','R10 injected denied','R10 injected corrupt']){
    assert.ok(section.includes('PASS '+test+' '),name+' missing '+test);
  }
  assert.ok(section.includes('PASS finale · all four shortest routes via keyboard: '+wins.join(' ')));
  assert.ok(section.includes('PASS '+name+' · 12 offline contexts · 0 external page requests · 0 page errors'));
  assert.equal((section.match(/PASS T11 (?:EN|ZH) /g)||[]).length,8);
  assert.deepEqual(d.runs[0].finale,wins);
  for(const [i,run] of d.runs.entries()){
    assert.equal(run.entry,i?'reference/index.html':input);
    assert.equal(run.mode,i?(name==='webkit'?'arrow keys':'WASD'):'mouse');
    assert.equal(run.filePersistence,'12/12 after reload');
    assert.ok(section.includes('PASS T12 '+run.entry+' · '+run.mode+' · 121 moves · 133/133 UI states · 36/36 stars · '+run.filePersistence));
    assert.equal(run.charts.length,12);
    let states=0,moves=0,stars=0,min=Infinity;
    for(const [index,chart] of run.charts.entries()){
      const level=index+1,expected=rows.filter(r=>+r.chart===level);
      const positions=expected.map(r=>r.teal+r.amber+(r.tide_after==='flow'?'F':'M'));
      assert.equal(chart.level,level);
      assert.deepEqual(chart.size,sizes[index<7?0:index<10?1:index===10?2:3]);
      assert.deepEqual(chart.observed,positions,name+' '+run.entry+' chart '+level);
      assert.equal(chart.commands,expected.slice(1).map(r=>r.keyboard).join(''));
      assert.equal(chart.commands.length,charts[index].par);
      assert.equal(chart.stars,3);
      if(name==='chrome' && !i)assert.equal(short[index],chart.observed.join(''));
      assert.equal(chart.pigments.length,positions.length);
      for(const colours of chart.pigments){
        assert.match(colours,/^\d+\/\d+\/\d+\/\d+$/);
        min=Math.min(min,...colours.split('/').map(Number));
      }
      stars+=chart.stars;states+=positions.length;moves+=chart.commands.length;
    }
    assert.deepEqual([states,moves,stars],[133,121,36]);assert.ok(min>=3);
    assert.ok(section.includes('smallest sample '+min+' pixels'));
    console.log('PASS stored '+name+' '+d.version+' · '+run.entry+' · '+run.mode+' · '+states+' UI states, '+moves+' moves, '+stars+' stars · min pigment count '+min);
    total+=states;inputs+=moves;
  }
}
assert.equal(total,798);assert.equal(inputs,726);
assert.ok(log.endsWith('COMPLETE · 3 engines · 6 full runs · 798 checked UI states · 234 responsive cases\n'));
console.log('PASS stored traces · '+total+' states · '+inputs+' moves · '+(2*total)+' cell probes · 4 distinct shortest routes on final chart');
console.log('SCOPE archived browser evidence only. Use live.cjs to repeat the interactions.');
