'use strict';
// Test a recipient's separate folders, with no repository nearby in the file tree.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {root,input,expect,checkWin,keys}=require('./driver.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'twin-tides-portable-'));
async function open(browser,dir,entry,test){
  const ctx=await browser.newContext({offline:true,viewport:{width:1280,height:720},reducedMotion:'reduce',serviceWorkers:'block'});
  try{
    const p=await ctx.newPage();
    const prefix=pathToFileURL(dir+path.sep).href;
    const other=[],errors=[];
    let local=0;
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',req=>{
      if(req.url().startsWith(prefix))local++;
      else if(!req.url().startsWith('data:'))other.push(new URL(req.url()).protocol);
    });
    await p.goto(pathToFileURL(path.join(dir,entry)).href);
    await p.locator('#board').waitFor({state:'visible'});
    assert.ok(await p.evaluate(()=>navigator.onLine===false&&!!document.querySelector('canvas').getContext('2d')));
    await test(p);
    assert.deepEqual(other,[]);assert.deepEqual(errors,[]);
    console.log('PASS isolated '+path.basename(dir)+' · '+local+' local requests · no outside requests or page errors');
  }finally{await ctx.close();}
}
async function main(){
  const task=path.join(temp,'task'),single=path.join(temp,'single'),source=path.join(temp,'source');
  execFileSync(process.execPath,['tools/handout.cjs',task],{cwd:root});
  assert.deepEqual(fs.readdirSync(task).sort(),['brief','starter']);
  assert.deepEqual(fs.readdirSync(path.join(task,'brief')),['BRIEF.md']);
  assert.deepEqual(fs.readdirSync(path.join(task,'starter')).sort(),['README.md','charts.js','core.js','index.html','scaffold.js']);
  fs.mkdirSync(single);
  fs.copyFileSync(path.join(root,input),path.join(single,input));
  fs.cpSync(path.join(root,'reference'),source,{recursive:true});
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  try {
    console.log('Portable folders · Chrome '+browser.version()+' · Node '+process.version+' · offline file:');
    await open(browser,task,'starter/index.html',async p=>{
      const menu=p.locator('#level');
      assert.equal(await menu.locator('option').count(),12);
      await menu.selectOption({index:11});
      await p.locator('[data-dir=U]').click();
      assert.match(await p.locator('#status').textContent(),/0 步 · TODO · move/);
      await p.locator('#hint').click();
      assert.match(await p.locator('#status').textContent(),/TODO · shortest/);
      console.log('PASS blank handout · 6 files · 12 choices · chart 12 move and hint incomplete');
    });
    for (const [dir,entry] of [[single,input],[source,'index.html']]){
      await open(browser,dir,entry,async p=>{
        await expect(p,{chart:1,moves:0,code:'B2B4F'});
        await keys(p,'wsaz');await expect(p,{moves:0,code:'B2B4F'});
        await keys(p,'dwd');await checkWin(p,1,3);
        await expect(p,{chart:1,moves:3,code:'D1D5M'});
        console.log('PASS '+path.basename(dir)+' · '+fs.readdirSync(dir).length+' file(s) · WSAZ back to start · DWD to D1D5M, 3 stars');
      });
    }
  }finally{await browser.close();}
}
main().finally(()=>fs.rmSync(temp,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1;});
