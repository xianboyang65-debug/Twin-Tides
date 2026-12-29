'use strict';
const assert = require('node:assert/strict');
const {input,sizes,frame,pad,txt,keys,rect,inspect,expect,dialog,checkWin,dismiss,idle,select} = require('./driver.cjs');
const {validGeometry} = require('./traverse.cjs');
const fresh={chart:1,moves:0,code:'B2B4F',undo:false,reset:false,hint:true,arrived:false};
const ongoing={chart:1,moves:1,code:'B1B3M'};
async function step(p,seq,wanted){
  await keys(p,seq);
  return expect(p,wanted,'after '+seq);
}
async function imageSignature(p) {
  // A read-only sample of the visible bitmap. Quantise before counting colours.
  const info=await p.locator('canvas').evaluate(c=>{
    const {width:w,height:h}=c;
    const d=c.getContext('2d').getImageData(0,0,w,h).data, seen=new Set();
    let sum=0;
    for(let y=0;y<h;y+=5)for(let x=0;x<w;x+=5) {
      const i=(y*w+x)*4, key=(d[i]>>3)*1024+(d[i+1]>>3)*32+(d[i+2]>>3);
      seen.add(key); sum=(sum*31+key)>>>0;
    }
    return {w,h,tones:seen.size,sum};
  });
  assert.equal(info.w,info.h);assert.ok(info.w>170&&info.tones>8,'blank or small canvas '+JSON.stringify(info));
  return info.sum;
}
async function starter({run}){
  await run('starter/index.html',{},async(p,shot)=>{
    const menu=p.locator('select#level');
    assert.equal(await menu.locator('option').count(),12);
    const images=new Set();
    for(let index=0;index<12;index++){
      await menu.selectOption({index}); await frame(p);
      images.add(await imageSignature(p));
      assert.match(await txt(p,'#status'),/0 步/);
    }
    assert.equal(images.size,12);
    await menu.selectOption({index:0});
    await p.locator('[data-dir=R]').click();
    assert.match(await txt(p,'#status'),/0 步 · TODO · move/);
    const fits=await p.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,
      document.documentElement.scrollHeight<=innerHeight,scrollY===0]);
    assert.deepEqual(fits,[true,true,true],'desktop starter must stay in view');
    await shot(p,'starter');
    await p.locator('#hint').click();
    assert.match(await txt(p,'#status'),/TODO · shortest/);
    for(const [width,height] of sizes.slice(1)){
      await p.setViewportSize({width,height});
      await frame(p);
      await menu.selectOption({index:11});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'starter overflow '+width);
      await p.locator('[data-dir=L]').click();
      assert.match(await txt(p,'#status'),/0 步 · TODO · move/);
    }
    console.log('PASS starter · file: · 12 selectable, distinct rendered charts · 4 widths · move and shortest still TODO');
  });
}
async function boundaries({run}){
  await run(input,{},async(p,shot)=>{
    await expect(p,fresh);
    await step(p,'d',{moves:1,code:'C2C4M'});
    await step(p,'w',{moves:2,code:'C1C5F'});
    await step(p,'d',{moves:3,code:'D1D5M',arrived:true});
    await checkWin(p,1,3);
    await dismiss(p);
    await step(p,'a',{moves:3,code:'D1D5M',arrived:true});
    await step(p,'z',{moves:2,code:'C1C5F',best:3});
    await step(p,'r',{...fresh,best:3});
    console.log('PASS T1 DWD · C2C4M C1C5F D1D5M · 3 stars · win lock, undo and reset retain best');
    await step(p,'w',ongoing);
    await step(p,'s',{...ongoing,tip:/同一格/});
    await step(p,'a',{...ongoing,tip:/都受阻/});
    await step(p,'z',fresh);
    console.log('PASS T2 WSAZ · clash and both blocked ignored · one undo returns B2B4F');
    await step(p,'wwss',{moves:4,code:'B3B4F'});
    await step(p,'w',{moves:5,code:'B2B3M'});
    await step(p,'s',{moves:5,code:'B2B3M',tip:/换位/});
    await shot(p,'swap');
    await step(p,'z',{moves:4,code:'B3B4F'});
    await step(p,'r',fresh);
    console.log('PASS T3 WWSSWS · follows into vacated cell · swap rejected at B2B3M, 5 moves');
    await step(p,'wh',{...ongoing,tip:/还需 4 步/});
    await step(p,'zh',{...fresh,tip:/还需 3 步/});
    await step(p,'d',{moves:1,code:'C2C4M'});
    await step(p,'r',fresh);
    console.log('PASS T7 WHZHDR · shortest remaining 4 then 3 · no hint charge · exact reset');
    await select(p,2);
    await step(p,'w',{moves:1,code:'A3D1M'});
    await step(p,'wa',{moves:3,code:'A2C2M'});
    await step(p,'w',{moves:4,code:'A1C3F'});
    await checkWin(p,2,4);
    console.log('PASS T4 WWAW · one boat stopped at each shore · 4 moves to A1C3F');
    for(const [level,seq] of [[3,'sddwd'],[4,'wwawdws']]){
      await select(p,level);
      if(level===4){
        await step(p,'wwawd',{moves:5,code:'E1A3M',arrived:false});
        await step(p,'a',{arrived:false,teal:'D1'});
        await step(p,'zr',{moves:0});
      }
      await keys(p,seq);await checkWin(p,level,seq.length);
    }
    console.log('PASS R6 · chart 4 single docking is reversible and cannot finish a chart');
    await select(p,5);
    await shot(p,'flow-open');
    await step(p,'w',{moves:1,code:'E4B3M'});await shot(p,'flow-closed');
    await step(p,'a',{moves:2,code:'D4C3F'});
    await keys(p,'wawaw');await checkWin(p,5,7);
    await select(p,6);
    await step(p,'dd',{moves:2,code:'C2B6M'});
    await step(p,'s',{moves:3,code:'C3B5F'});await shot(p,'mirror-closed');
    await step(p,'d',{moves:4,code:'D3C5M'});
    await keys(p,'sdsws');await checkWin(p,6,9);
    console.log('PASS T5 chart 5 WA and chart 6 DDSD · enter on matching tide, leave after closure');
    await select(p,7);
    await step(p,'a',{moves:1,code:'C3D1F',tip:/定潮/});
    await step(p,'s',{moves:2,code:'C3D2M'});await shot(p,'anchor');
    await step(p,'w',{moves:3,code:'C2D3F'});
    await step(p,'a',{moves:4,code:'B2C3F',tip:/定潮/});
    console.log('PASS T6 chart 7 ASWA · C3D1F C3D2M C2D3F B2C3F · only fresh entries hold');
  });
}
async function scores({run}){
  await run(input,{},async(p,shot)=>{
    await p.locator('#lang').click();
    for(const [seq,grade,best] of [['wwdsdw',1,6],['wwdwd',2,5],['dwd',3,3],['wwdsdw',1,3]]){
      await keys(p,seq);await checkWin(p,1,seq.length,grade);
      assert.match(await txt(p,'.smallprint'),new RegExp('Chart best: '+best+' moves'));
      if(best===6)await shot(p,'one-star');
      await p.keyboard.press('r');
      await expect(p,{...fresh,best:best===3?3:best===5?2:1,modal:false});
    }
    await p.reload();await p.locator('#board').waitFor();
    await expect(p,{lang:'en',chart:2,moves:0});
    await p.keyboard.press('m');await dialog(p,'Voyage log');
    assert.match(await txt(p,'#modal-eyebrow'),/1 \/ 12.*3\/36/);
    assert.equal(await p.locator('.route-index button:disabled').count(),10);
    assert.equal(await txt(p,'.route-index button:first-child small'),'Best 3');
    await p.locator('.route-index button').first().click();await idle(p);
    console.log('PASS T8 · 6/5/3/6 moves = 1/2/3/1 stars · best 3 · 10 locked · 3/36 after reload · English 1 star');
    await p.keyboard.down('d');await p.keyboard.down('d');await p.keyboard.up('d');
    await expect(p,{moves:1,code:'C2C4M',spoken:/1 move ·/});
    assert.equal(await txt(p,'[data-t=steps]'),'Move');
    await p.keyboard.press('m');await dialog(p,'Voyage log');
    await p.keyboard.press('ArrowDown');await keys(p,'wrhz');
    await expect(p,{moves:1,code:'C2C4M',modal:true});
    await dismiss(p);
    await step(p,'w',{moves:2,spoken:/2 moves ·/,code:'C1C5F'});
    assert.equal(await txt(p,'[data-t=steps]'),'Moves');
    await p.locator('#lang').click();await expect(p,{lang:'zh-Hans',moves:2});
    await p.keyboard.press('Shift+Slash');await dialog(p,'航海手册');
    await keys(p,'d');await expect(p,{moves:2,code:'C1C5F',modal:true});
    await p.locator('#close').click();await idle(p);
    await p.keyboard.press('Shift+/');await dialog(p,'航海手册');await dismiss(p);
    await p.keyboard.press('?');await dialog(p,'航海手册');await dismiss(p);
    console.log('PASS T9 · EN/ZH, repeated key held, 1 move / 2 moves, log and guide block steering');
  });
}
async function pointer({run}){
  await run(input,{},async(p,shot)=>{
    const d=await rect(p,pad('R')), board=await rect(p,'#board');
    const cell=board.width/5.4;
    await p.mouse.move(d.cx,d.cy);await p.mouse.down();
    await expect(p,{...fresh,headA:'R',headB:'R'});
    assert.equal(await p.locator('[data-d=R].pressed').count(),1);
    await p.mouse.move(d.x-16,d.cy,{steps:4});await p.mouse.up();
    await expect(p,fresh);
    assert.equal(await p.locator('[data-d].pressed').count(),0);
    await p.mouse.click(d.cx,d.cy);
    await expect(p,{moves:1,code:'C2C4M'});
    await p.mouse.move(board.cx,board.cy);await p.mouse.down();
    await p.mouse.move(board.cx,board.cy-cell,{steps:5});
    await expect(p,{moves:1,code:'C2C4M',headA:'U',headB:'D'});
    await shot(p,'preview');
    await p.mouse.up();
    await expect(p,{moves:2,code:'C1C5F'});
    await p.mouse.click(board.x+cell*3.7,board.y+cell*.7);
    await checkWin(p,1,3);
    console.log('PASS T10 · mouse press/drag out/release 0 · click 1 · swipe up 2 · adjacent tap 3 · preview matches arrival');
    await p.keyboard.press('r');
    for(const [dx,dy] of [[0,0],[.16,0],[.8,.8],[-.8,.8],[.9,-.9]]){
      await p.mouse.move(board.cx,board.cy);await p.mouse.down();
      await p.mouse.move(board.cx+cell*dx,board.cy+cell*dy,{steps:3});await p.mouse.up();
      await expect(p,fresh);
    }
    await p.locator(pad('R')).focus();await p.keyboard.press('Enter');
    await expect(p,{moves:1,code:'C2C4M'});
    await p.locator(pad('U')).focus();await p.keyboard.press('Space');
    await expect(p,{moves:2,code:'C1C5F'});
    console.log('PASS pointer boundaries · nonadjacent, short and diagonal drags ignored · Enter and Space activate once');
  });
}
module.exports={starter,boundaries,scores,pointer,imageSignature};

async function faults({run}) {
  for(const seed of ['denied','corrupt']){
    await run(input,{seed,size:[320,640]},async p=>{
      await expect(p,fresh);
      if(seed==='denied')assert.match(await txt(p,'#save'),/本页/);
      else assert.equal(await txt(p,'#save'),'');
      await keys(p,'dwd');await checkWin(p,1,3);
      const body=await txt(p,'#modal-body');
      assert.equal(body.includes('本页'),seed==='denied');
      await p.locator('.dialog-actions .primary').click();
      await expect(p,{chart:2,moves:0,modal:false});
      await step(p,'wwaw',{chart:2,moves:4,arrived:true});
      await checkWin(p,2,4);
      console.log('PASS R10 injected '+seed+' storage · fresh chart 1 to chart 2 win in one session');
    });
  }
}
async function layout({run}){
  await run(input,{size:sizes[3],dpr:2},async(p,shot)=>{
    for(const en of [false,true]){
      if(en)await p.locator('#lang').click();
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});await frame(p);
        await expect(p,{...fresh,lang:en?'en':'zh-Hans'});
        const g=await validGeometry(p,'T11 '+width);
        await imageSignature(p);
        assert.equal(g.width,width);assert.equal(g.height,height);
        assert.equal(await p.evaluate(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches),true);
        assert.equal(await p.locator('#board').evaluate(el=>el.width),Math.round(2*(await rect(p,'#board')).width));
        if(!en&&width===390)await shot(p,'portrait');
        if(en&&width===320)await shot(p,'english');
        let pop=[];
        for(const id of ['#maps','#guide']){
          await p.locator(id).click();await dialog(p);
          const facts=await p.locator('dialog').evaluate((el)=>{
            const b=el.getBoundingClientRect();
            const startOk=b.left>=-.5&&b.top>=-.5&&b.bottom<=innerHeight+.5&&b.right<=innerWidth+.5;
            const end=el.querySelector('.dialog-actions .primary')||el.querySelector('.route-index button:last-child');
            end.scrollIntoView({block:'end',behavior:'instant'});
            const r=end.getBoundingClientRect();
            const overflow=el.scrollWidth-el.clientWidth;
            const buttons=Array.from(el.querySelectorAll('button'));
            const clipped=buttons.filter(item=>item.scrollWidth>item.clientWidth+1).length;
            return {startOk,endOk:r.y>=b.y-1&&r.bottom<=b.bottom+1,overflow,clipped,scroll:el.scrollHeight>el.clientHeight};
          });
          assert.deepEqual([facts.startOk,facts.endOk,facts.overflow,facts.clipped],[true,true,0,0],id+' '+width+' '+JSON.stringify(facts));
          pop.push(facts.scroll?'scroll':'fit');
          await dismiss(p);
        }
        console.log('PASS T11 '+(en?'EN':'ZH')+' '+width+'x'+height+' dpr='+g.dpr+' board='+g.board+' lowest='+g.last+' panels='+pop.join('/')+' · no horizontal overflow');
      }
    }
  });
}
async function normalMotion({run}){
  await run(input,{motion:'no-preference',size:[1280,720]},async p=>{
    assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),false);
    await keys(p,'dwdz');
    await expect(p,{moves:2,code:'C1C5F',modal:false});
    // Cross the 570 ms result timer to catch an old win dialog reappearing.
    await p.waitForTimeout(760);
    await expect(p,{moves:2,code:'C1C5F',modal:false,best:3});
    await p.keyboard.press('d');await checkWin(p,1,3);
    await p.keyboard.press('r');
    await p.keyboard.press('w');
    await p.setViewportSize({width:320,height:640});await frame(p);
    await expect(p,ongoing);
    await p.setViewportSize({width:680,height:375});await frame(p);
    await expect(p,ongoing);await validGeometry(p,'T11 orientation');
    await p.keyboard.press('z');await expect(p,fresh);
    console.log('PASS motion enabled · prompt undo cancels pending win · replay wins · portrait/landscape retained state');
  });
}
async function touch({run}){
  await run(input,{touch:true,size:[390,844],dpr:2},async p=>{
    // WebKit/Firefox on desktops can advertise zero hardware touches while
    // delivering the emulated input. Check the dispatched event itself.
    const events=await p.evaluateHandle(()=>{
      const trail=[];
      for(const type of ['pointerdown','pointerup']){
        document.addEventListener(type,e=>trail.push([type,e.pointerType,e.isTrusted]),true);
      }
      return trail;
    });
    for(const [d,stepNo,wanted] of [['R',1,'C2C4M'],['U',2,'C1C5F']]){
      const button=await rect(p,pad(d));
      await p.touchscreen.tap(button.cx,button.cy);
      await expect(p,{moves:stepNo,code:wanted});
    }
    const b=await rect(p,'#board'), unit=b.width/5.4;
    await p.touchscreen.tap(b.x+3.7*unit,b.y+.7*unit);
    await checkWin(p,1,3);
    const actual=await events.jsonValue();await events.dispose();
    assert.deepEqual(actual,Array.from({length:6},(_,i)=>[i%2?'pointerup':'pointerdown','touch',true]));
    console.log('PASS touch emulation · 3 trusted touch pointer pairs · two helm taps, one adjacent cell · 3 moves');
  });
}
Object.assign(module.exports,{faults,layout,normalMotion,touch});
