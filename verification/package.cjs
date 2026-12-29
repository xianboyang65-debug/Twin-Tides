'use strict';
/* Check what the recipient can actually separate, run and grade. No browser tools required. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const base=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
const sha=f=>createHash('sha256').update(fs.readFileSync(path.join(base,f))).digest('hex');
const exec=(file,...args)=>spawnSync(process.execPath,[file,...args],{cwd:base,encoding:'utf8'});
function privateInputs(){
  const brief=read('brief/BRIEF.md');
  const rows=[...brief.matchAll(/^\| R(\d+) \|.+\|.+\|$/gm)].map(m=>+m[1]);
  assert.deepEqual(rows,Array.from({length:12},(_,i)=>i+1));
  const tests=[...read('verification/PLAYTEST.md').matchAll(/^\| T(\d+) \| (R[^|]+) \|[^|]+\|[^|]+\|$/gm)];
  assert.deepEqual(tests.map(m=>+m[1]),rows);
  const covered=new Set(tests.flatMap(m=>m[2].match(/R\d+/g)||[]));
  for(const i of rows)assert.ok(covered.has('R'+i),'Missing play check R'+i);
  console.log('PASS brief · R1–R12 with explicit pass conditions · T1–T12 cover all twelve');
  const expected=['README.md','charts.js','core.js','index.html','scaffold.js'];
  assert.deepEqual(fs.readdirSync(path.join(base,'starter')).sort(),expected);
  for(const part of ['starter','reference']){
    const html=read(part+'/index.html');
    const refs=[...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(s=>!s.startsWith('#')&&!s.startsWith('data:'));
    assert.deepEqual(refs,part==='starter'?['charts.js','core.js','scaffold.js']:['game.css','charts.js','core.js','sea.js','helm.js']);
    for(const name of refs){
      const raw=read(part+'/'+name);assert.ok(raw.length>0);
      const requires=raw.match(/\brequire\s*\([^)]*\)/g)||[];
      assert.deepEqual(requires,part==='reference'&&name==='sea.js'?["require('./core')"]:[]);
      assert.doesNotMatch(raw,/\b(?:fetch|XMLHttpRequest|WebSocket|importScripts)\s*\(|@import\s|\burl\(\s*['"]?https?:/,name+' has a network or external import');
    }
    console.log('PASS '+part+' · self-contained index.html + '+refs.join(' + '));
  }
  assert.equal(sha('starter/charts.js'),sha('reference/charts.js'));
  const data=require('../starter/charts.js');
  assert.equal(data.length,12);
  for(const chart of data)assert.deepEqual(Object.keys(chart).sort(),['grid','id','par','tide','tip','title']);
  const sc=require('../starter/core.js');
  assert.throws(()=>sc.parse({grid:['A.B',,'a.b'],tide:0}));
  for(const spec of data){
    const chart=sc.parse(spec),run=sc.voyage(chart);
    assert.equal(run.steps(),0);
    assert.throws(()=>run.move('R'),/TODO · move/);
    assert.throws(()=>run.route(),/TODO · shortest/);
    assert.throws(()=>run.forecast('R'),/TODO · sail/);
    assert.equal(run.steps(),0);
  }
  console.log('PASS shared chart set · 12 inputs, no solution keys, SHA-256 '+sha('starter/charts.js'));
  const negative=exec('verification/run.cjs','starter');
  assert.equal(negative.status,1,'blank starter must be rejected');
  assert.match(negative.stderr,/INCOMPLETE .*TODO · sail/);
  console.log('PASS negative control · starter exit 1 · '+negative.stderr.trim());
  const positive=exec('verification/run.cjs','reference');
  assert.equal(positive.status,0,positive.stderr);
  const coverage=positive.stdout.split('\n').find(s=>s.startsWith('RESULT'));
  assert.match(coverage,/23 groups passed · 12054 reachable states/);
  console.log('PASS reference exit 0 · '+coverage);
  const baseline='notes/baseline/Twin-Tides.html';
  assert.equal(sha(baseline),'fe379912502239c5875eb798e072e9074ad701fdc3a1901abf5ff344c9a2bfdb');
  assert.equal(Buffer.byteLength(read(baseline)),77772);
  assert.ok(read(baseline).includes(read('reference/charts.js')));
  console.log('PASS baseline · 77772 bytes · matching charts · SHA-256 '+sha(baseline));
  const html=read('Twin-Tides.html');
  assert.equal(require('../tools/pack.cjs').pack(),html);
  console.log('PASS rebuild · '+Buffer.byteLength(html)+' bytes · SHA-256 '+sha('Twin-Tides.html'));
}
privateInputs();
