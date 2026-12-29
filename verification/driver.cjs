'use strict';
/* Optional black-box browser driver. Nothing from this file is linked by the game. */
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const os = require('node:os');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '..');
const file = name => pathToFileURL(path.join(root, name)).href;
const names = ['chrome', 'webkit', 'firefox'];
const input = 'Twin-Tides.html';
const sizes = [[1280,720],[390,844],[680,375],[320,640]];
const hash = name => createHash('sha256').update(fs.readFileSync(path.resolve(root,name))).digest('hex');
const frame = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
const key = {U:'ArrowUp',R:'ArrowRight',D:'ArrowDown',L:'ArrowLeft'};
const pad = d => '[data-d="'+d+'"]';
const txt = (p, selector) => p.locator(selector).textContent();
async function keys(p, sequence) {
  for (const letter of sequence.toLowerCase()) await p.keyboard.press(letter);
}
async function rect(p,selector) {
  const b = await p.locator(selector).boundingBox();
  assert.ok(b && b.width > 1 && b.height > 1, 'no visible box for '+selector);
  return {...b, cx:b.x+b.width/2, cy:b.y+b.height/2};
}
async function inspect(p) {
  // Read the public UI, including the board description exposed to assistive technology.
  // No handle to the game's engine, current voyage, or hint solver is used here.
  return p.evaluate(() => {
    const el = id => document.getElementById(id);
    const val = id => el(id).textContent;
    const spoken = val('spoken');
    const [teal,amber] = [...spoken.matchAll(/([A-I][1-9]) → ([A-I][1-9])/g)];
    const tide = {'顺潮':'F','镜潮':'M','Flow tide':'F','Mirror tide':'M'}[val('phase')];
    return {
      chart: Number(val('chartno').match(/[0-9]+/)[0]), title:val('chartname'),
      moves: Number(val('steps')), par:Number(val('par')),
      teal:teal[1], amber:amber[1], goals:teal[2]+amber[2],
      tide, code:teal[1]+amber[1]+tide, tip:val('tip'),
      undo:!el('undo').disabled, reset:!el('reset').disabled, hint:!el('hint').disabled,
      pad: !el('pad').hidden, arrived: !el('arrived').hidden, modal:el('modal').open,
      headA: el('headA').dataset.way, headB:el('headB').dataset.way,
      spoken, best:val('bestdot').length, lang:document.documentElement.lang
    };
  });
}
async function expect(p, requirements, context='observation') {
  const snap = await inspect(p);
  for (const [k,v] of Object.entries(requirements)) {
    if (v instanceof RegExp) assert.match(snap[k], v, context+' / '+k+' got '+snap[k]);
    else assert.equal(snap[k],v,context+' / '+k+' got '+snap[k]+' wanted '+v);
  }
  return snap;
}
async function dialog(p, expected) {
  await p.locator('dialog[open]').waitFor({state:'visible'});
  if (expected) assert.equal(await txt(p,'#modal-title'),expected);
}
async function checkWin(p, level, count, grade=3) {
  await dialog(p);
  const s = await expect(p,{chart:level,moves:count,pad:false,arrived:true,hint:false});
  const en = s.lang === 'en';
  const title = level===12 ? ['群岛通航','All lights reached'] : ['双帆到港','Lights reached'];
  assert.equal(await txt(p,'#modal-title'),title[+en]);
  const label = await p.locator('.report .stars').getAttribute('aria-label');
  assert.equal(label,grade+(en?(grade===1?' star':' stars'):' 星'));
  assert.equal(await p.locator('.report .stars svg:not(.dimmed)').count(),grade);
  assert.equal(await p.locator('.report .stars svg.dimmed').count(),3-grade);
  const detail = await txt(p,'.report .detail');
  assert.equal(detail,en?count+(count===1?' move':' moves')+' · Par '+s.par:count+' 航步 · 最短 '+s.par+' 步');
  assert.equal(s.teal+s.amber,s.goals);
}
async function idle(p) { await p.locator('dialog[open]').waitFor({state:'detached'}); }
async function dismiss(p) { await p.keyboard.press('Escape'); await idle(p); }
async function select(p, level) {
  const current = await inspect(p);
  if (current.modal) await dismiss(p);
  await p.keyboard.press('m');
  await dialog(p);
  const item=p.locator('.route-index button').nth(level-1);
  assert.equal(await item.isEnabled(),true, 'locked chart '+level);
  await item.click();
  await idle(p);
  if(current.chart===level)await p.keyboard.press('r');
  await expect(p,{chart:level,moves:0});
}
function captureFactory(out, engine) {
  return async function capture(p, tag) {
    if(!out) return;
    assert.match(tag,/^[a-z0-9-]+$/);
    await frame(p);
    await p.screenshot({path:path.join(out,engine+'-'+tag+'.png'),scale:'css'});
  };
}
async function launch(engine, out, fn) {
  const pw = require('playwright-core');
  const kind = engine==='chrome' ? 'chromium' : engine;
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'twin-tides-test-'));
  let browser;
  const stats={pages:0,external:0,errors:0};
  try {
    // Give Firefox a disposable app-data directory even on systems with a locked default profile.
    let options={headless:true,timeout:45000};
    if(engine==='chrome')options.channel='chrome';
    if(engine==='firefox'){
      for(const sub of ['Library/Application Support/Firefox/Profiles','Library/Caches/Firefox/Profiles','tmp'])
        fs.mkdirSync(path.join(home,sub),{recursive:true});
      options.env={...process.env,HOME:home,CFFIXED_USER_HOME:home,TMPDIR:path.join(home,'tmp'),MOZ_NO_REMOTE:'1'};
    }
    browser=await pw[kind].launch(options);
    console.log('ENGINE '+engine+' '+browser.version()+' · headless · fresh contexts');
    const capture=captureFactory(out,engine);
    const run=async (entry, config, test)=>{
      const {size=[1280,720],touch=false,motion='reduce',seed=null,dpr=1}=config;
      const [width,height]=size;
      const context=await browser.newContext({
        viewport:{width,height},screen:{width,height},deviceScaleFactor:dpr,
        locale:'zh-CN',hasTouch:touch, reducedMotion:motion,
        acceptDownloads:false,offline:true,serviceWorkers:'block'
      });
      stats.pages++;
      const errors=[],external=[];
      try{
        // Only the two explicitly named fault-injection fixtures use init scripts.
        if(seed==='denied')await context.addInitScript(()=>{
          Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Test fixture','SecurityError');}});
        });
        if(seed==='corrupt')await context.addInitScript(()=>localStorage.setItem('twin-tides.progress.1','{"v":1,"best":['));
        const p=await context.newPage();
        p.setDefaultTimeout(7500);
        p.on('pageerror',err=>errors.push(err.message));
        p.on('request',request=>{
          const url=request.url();
          if(!(url.startsWith(file('')+'/') || url.startsWith('data:')))external.push(new URL(url).protocol);
        });
        await p.goto(file(entry),{waitUntil:'load'});
        await p.locator('#board').waitFor({state:'visible'});
        await p.evaluate(()=>document.fonts.ready.then(()=>true));
        await frame(p);
        assert.equal(await p.evaluate(()=>navigator.onLine),false,'expected offline browser context');
        assert.equal(await p.evaluate(()=>!!document.querySelector('canvas').getContext('2d')),true);
        assert.deepEqual(errors,[]);
        await test(p,capture);
        assert.deepEqual(errors,[],'Uncaught page errors: '+errors.join(' | '));
        assert.deepEqual(external,[],'Unexpected request protocols: '+external.join(','));
      } finally {
        stats.errors+=errors.length; stats.external+=external.length;
        await context.close();
      }
    };
    await fn({run,engine,version:browser.version(),capture,stats});
    console.log('PASS '+engine+' · '+stats.pages+' offline contexts · '+stats.external+' external page requests · '+stats.errors+' page errors');
  } finally {
    if(browser) await browser.close();
    // Remove only the test subtrees created above. macOS may populate a
    // disposable home with protected system folders. Leave those to the OS.
    if (engine==='firefox' && process.platform==='darwin') {
      for (const leaf of ['Library','tmp']) {
        fs.rmSync(path.join(home,leaf),{recursive:true,force:true,maxRetries:3});
      }
      if (fs.readdirSync(home).length) {
        console.log('NOTE Firefox · OS-managed folders retained in a disposable temporary home.');
      } else fs.rmdirSync(home);
    } else fs.rmSync(home,{recursive:true,force:true,maxRetries:3});
  }
}
module.exports={root,file,input,names,sizes,hash,frame,key,pad,txt,keys,rect,inspect,expect,dialog,checkWin,idle,dismiss,select,launch};
