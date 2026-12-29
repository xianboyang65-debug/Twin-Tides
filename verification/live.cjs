'use strict';
/* Optional real-browser runs. See verification/README.md for the test-only driver setup. */
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {root,names,launch,input,hash}=require('./driver.cjs');
const {traverse}=require('./traverse.cjs');
const {starter,boundaries,scores,pointer,faults,layout,normalMotion,touch}=require('./interactions.cjs');
const {sweep}=require('./responsive.cjs');
const {pack}=require('../tools/pack.cjs');
const {version:driver}=require('playwright-core/package.json');

async function main() {
  const [requested='all',option,dest,...extra]=process.argv.slice(2);
  assert.ok(names.includes(requested)||requested==='all','Choose chrome, webkit, firefox or all');
  assert.ok(!extra.length && (!option||(option==='--record'&&dest)),'Use --record NEW_FOLDER');
  assert.equal(fs.readFileSync(path.join(root,input),'utf8'),pack(),'rebuild the single-file game first');
  const out=dest?path.resolve(dest):null;
  if(out){
    const base=fs.realpathSync(path.dirname(out));
    const safePath=path.join(base,path.basename(out));
    assert.ok(!safePath.startsWith(root+path.sep)&&safePath!==root,'Use a new folder outside the repository');
    fs.mkdirSync(out);
  }
  const stamp=hash(input);
  const engines=requested==='all'?names:[requested];
  console.log('Twin Tides browser checks · '+process.platform+' '+process.arch+' · Node '+process.version+' · playwright-core '+driver);
  console.log('Offline file entry SHA-256 '+stamp);
  console.log('All chart actions use UI controls. The two R10 storage fault cases run separately.');
  for(const engine of engines){
    let proof;
    await launch(engine,out,async ctx=>{
      const {version,stats}=ctx;
      await starter(ctx);
      await boundaries(ctx);
      await scores(ctx);
      await pointer(ctx);
      await faults(ctx);
      await layout(ctx);
      await normalMotion(ctx);
      await touch(ctx);
      await sweep(ctx);
      const runs=[];
      for(const entry of [input,'reference/index.html']){
        console.log('T12 '+entry);
        runs.push(await traverse(ctx,entry));
      }
      assert.equal(stats.pages,12);
      proof={format:1,engine,version,driver,node:process.version,platform:process.platform+' '+process.arch,
        sha256:stamp,bytes:fs.statSync(path.join(root,input)).size,stats,runs};
    });
    assert.equal(stamp,hash(input),'build changed during run');
    if(out){
      fs.writeFileSync(path.join(out,engine+'.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
      if(engine==='chrome'){
        const trace=proof.runs[0].charts.map(c=>c.observed.join('')).join('\n')+'\n';
        fs.writeFileSync(path.join(out,'browser-proof.txt'),trace,{flag:'wx'});
      }
    }
  }
  console.log('COMPLETE · '+engines.length+' engines · '+engines.length*2+' full runs · '+engines.length*266+' checked UI states · '+engines.length*78+' responsive cases');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
