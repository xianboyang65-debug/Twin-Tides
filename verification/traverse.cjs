'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {input,sizes,frame,pad,key,expect,inspect,txt,checkWin,dismiss,dialog,idle,select,keys} = require('./driver.cjs');
const specs = require('../starter/charts.js');
const {model,order} = require('./oracle.cjs');
const [fields,...lines]=fs.readFileSync(path.join(__dirname,'steps.tsv'),'utf8').trimEnd().split(/\r?\n/).map(s=>s.split('\t'));
const matrix=lines.map(row=>Object.fromEntries(fields.map((key,i)=>[key,row[i]])));
const toKey={U:'W',L:'A',D:'S',R:'D'};

// Reconstruct every shortest solution independently from the starter map,
// keeping equal-depth arrivals. A single frozen answer is not an oracle.
function solutions(spec){
  const m=model(spec);
  const list=[[m.start,'']], depth=new Map([[String(m.start),0]]), hits=[];
  for(let j=0;j<list.length;j++){
    const [state,seq]=list[j];
    if(m.won(state)){ hits.push(seq);continue; }
    if(seq.length>=spec.par)continue;
    for(const dir of order) {
      const r=m.go(state,dir), id=String(r.state);
      if(r.reason || depth.get(id)<seq.length+1)continue;
      depth.set(id,seq.length+1);
      list.push([r.state,seq+dir]);
    }
  }
  assert.ok(hits.length && hits.every(seq=>seq.length===spec.par));
  return hits.map(seq=>[...seq].map(d=>toKey[d]).join(''));
}

async function turn(p,entry,engine,dir) {
  if (entry===input) {
    await p.locator(pad(dir)).click();
  } else if (engine==='webkit') {
    await p.keyboard.press(key[dir]);
  } else {
    await p.keyboard.press(toKey[dir].toLowerCase());
  }
}
async function validGeometry(p,title) {
  const g=await p.evaluate(()=>{
    const bb=q=>document.querySelector(q).getBoundingClientRect();
    const bad=[];
    let lower=0;
    for(const sel of ['canvas','#steps','#par','#phase','#chartname','#tip','#hint','#undo','#reset','#maps','#guide','#lang','#pad:not([hidden]) button','#arrived:not([hidden]) button']){
      for(const node of document.querySelectorAll(sel)){
        const b=node.getBoundingClientRect();
        if(!b.width||!b.height||b.x<-.8||b.right>innerWidth+.8||b.y<-.8||b.bottom>innerHeight+.8)bad.push([sel,Math.round(b.x),Math.round(b.right),Math.round(b.y),Math.round(b.bottom)]);
        lower=Math.max(lower,b.bottom);
      }
    }
    const a=bb('#board'), t=bb('#phase');
    const overlap=!(a.right<=t.x||a.x>=t.right||a.bottom<=t.y||a.y>=t.bottom);
    return {bad,overlap,docWidth:document.documentElement.scrollWidth,width:innerWidth,height:innerHeight,board:Math.round(a.width),last:Math.round(lower),dpr:devicePixelRatio};
  });
  assert.ok(!g.overlap&&g.docWidth===g.width&&g.board>=220&&g.bad.length===0,title+' '+JSON.stringify(g));
  return g;
}
// An accessibility label could be correct even if the bitmap never redraws.
// Sample the light foresail on the left and the coloured sail on the right of
// each predicted mast. These ink counts are a rendering probe, not image OCR.
async function paintCheck(p,spec,row,tag) {
  const counts=await p.locator('canvas').evaluate((c,{cells,n,targets})=>{
    const g=c.getContext('2d'), scale=c.width/(100*n+40);
    return cells.map((cell,i)=>{
      const col=cell.charCodeAt(0)-65,r=Number(cell.slice(1))-1;
      const small=targets.includes(cell);
      const unit=scale*(small?.77:1);
      const x=(70+100*col+(small?6:0))*scale, y=(70+100*r+(small?11:0))*scale;
      const side=Math.ceil(33*unit);
      const {data,width}=g.getImageData(Math.round(x)-side,Math.round(y)-side,side*2,side*2);
      let light=0,colour=0;
      for(let j=0;j<data.length;j+=4){
        const dx=(j/4%width-side)/unit,dy=(Math.floor(j/4/width)-side)/unit;
        if(dy< -28||dy>6)continue;
        const red=data[j],green=data[j+1],blue=data[j+2];
        if(dx< -5 && red>190 && green>194 && blue>144 && Math.abs(red-green)<30)light++;
        if(dx>2 && dx<29 && (i===0 ?
            green>150 && blue>142 && green-red>50 && blue-red>32 :
            red>184 && green>70 && red-green>38 && red-blue>89))colour++;
      }
      return [light,colour];
    });
  },{n:spec.grid.length,cells:[row.teal,row.amber],targets:spec.grid.flatMap((line,r)=>
    Array.from(line,(ch,c)=>'ab'.includes(ch)?String.fromCharCode(65+c)+(r+1):null).filter(Boolean))});
  assert.ok(counts.flat().every(n=>n>=3),tag+' missing sail pigments '+JSON.stringify(counts));
  return counts;
}
async function traverse({run,engine},entry) {
  const record={entry,mode:entry===input?'mouse':engine==='webkit'?'arrow keys':'WASD',charts:[]};
  await run(entry,{},async (p,capture)=>{
    if(entry!==input)await p.locator('#lang').click();
    for (let level=1;level<=12;level++){
      const [width,height]=sizes[level<=7?0:level<=10?1:level===11?2:3];
      await p.setViewportSize({width,height});await frame(p);
      const spec=specs[level-1], rows=matrix.filter(v=>+v.chart===level);
      const item={level,size:[width,height],commands:'',observed:[],pigments:[]};
      assert.equal(rows.length,spec.par+1);
      if (entry===input && [1,5,7,9,11,12].includes(level))await capture(p,'chart-'+level);
      for(const row of rows){
        const tag=entry+' chart '+level+' @'+row.step;
        if(+row.step>0){
          await turn(p,entry,engine,row.direction);
          item.commands+=row.keyboard;
        }
        const s=await expect(p,{
          chart:level,moves:+row.step,teal:row.teal,amber:row.amber,
          tide:row.tide_after==='flow'?'F':'M',par:spec.par,
          undo:row.undo_enabled==='yes',reset:row.reset_enabled==='yes',
          hint:row.hint_enabled==='yes',pad:row.pad_visible==='yes',arrived:row.won==='yes',
          title:spec.title[entry===input?0:1]
        },tag);
        await validGeometry(p,tag);
        item.observed.push(s.code);
        item.pigments.push((await paintCheck(p,spec,row,tag)).flat().join('/'));
      }
      await checkWin(p,level,spec.par);
      item.stars=await p.locator('.stars svg:not(.dimmed)').count();
      console.log('  '+String(level).padStart(2,'0')+' '+width+'x'+height+' '+item.commands+' '+item.observed.length+'/'+rows.length+' '+item.observed.at(-1)+' '+item.stars+'★');
      if(level===12){
        assert.match(await txt(p,'#modal-body'),/36 \/ 36/);
        if(entry===input)await capture(p,'finish');
      }
      await p.locator('#modal-body .primary').click();
      if(level!==12)await idle(p);
      record.charts.push(item);
    }
    await dialog(p);
    assert.match(await txt(p,'#modal-eyebrow'),/12 \/ 12.*36\/36/);
    assert.equal(await p.locator('.route-index button:enabled').count(),12);
    assert.equal(await p.locator('.route-index .marks').allTextContents().then(xs=>xs.filter(x=>x==='✦✦✦').length),12);
    if(entry===input)await capture(p,'logbook');
    await dismiss(p);
    await keys(p,'z');
    await expect(p,{moves:23,code:'A5A3M',best:3,arrived:false});
    await keys(p,'h');
    await expect(p,{moves:23,tip:/还需 1 步|1 move left/});
    if(entry===input){
      await keys(p,'r');
      const ways=solutions(specs[11]);
      assert.equal(ways.length,4);assert.equal(new Set(ways).size,4);
      for(const way of ways){
        await keys(p,way);
        await checkWin(p,12,24);
        await p.locator('.dialog-actions .secondary').click();
        await expect(p,{moves:0,best:3,chart:12});
      }
      record.finale=ways;
      console.log('PASS finale · all four shortest routes via keyboard: '+ways.join(' '));
    }
    await select(p,1);
    await expect(p,{chart:1,moves:0,best:3});
    await p.reload();
    await p.locator('#board').waitFor();
    const after=await inspect(p);
    // file: storage policies vary. Check retention when storage is available.
    if(await txt(p,'#save')){
      assert.equal(after.chart,1);assert.equal(after.best,0);
      record.filePersistence='session only';
    }else{
      assert.equal(after.chart,12);assert.equal(after.best,3);assert.equal(after.moves,0);
      assert.equal(after.lang,entry===input?'zh-Hans':'en');
      await keys(p,'m');await dialog(p);
      assert.match(await txt(p,'#modal-eyebrow'),/12 \/ 12.*36\/36/);
      record.filePersistence='12/12 after reload';
    }
  });
  const samples=record.charts.reduce((n,c)=>n+c.observed.length,0);
  assert.equal(samples,133);
  const probes=record.charts.flatMap(c=>c.pigments);
  assert.equal(probes.length,samples);
  console.log('PASS bitmap · '+probes.length+' states × 2 predicted cells · white and coloured sails · smallest sample '+Math.min(...probes.flatMap(x=>x.split('/').map(Number)))+' pixels');
  console.log('PASS T12 '+entry+' · '+record.mode+' · 121 moves · 133/133 UI states · 36/36 stars · '+record.filePersistence);
  return record;
}
module.exports={traverse,solutions,validGeometry};
