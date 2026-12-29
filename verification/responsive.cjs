'use strict';
const assert = require('node:assert/strict');
const {input,frame} = require('./driver.cjs');
const {validGeometry} = require('./traverse.cjs');
// The four required sizes are tested again with panels in interactions.cjs.
// This sweep covers both sides of the layout breakpoints on the initial chart.
const screens=[
  [1280,720],[1440,900],[1920,1080],[1024,768],[1024,590],
  [880,680],[880,721],[920,763],[945,780],[1100,795],
  [829,590],[828,590],[840,610],[830,590],[834,1194],
  [820,1180],[768,1024],[744,1133],[412,915],[430,932],
  [375,812],[375,667],[360,740],[360,640],[390,844],
  [320,640],[320,600],[320,590],[320,568],[568,320],
  [568,375],[590,375],[600,360],[640,360],[680,375],
  [844,390],[915,412],[720,540],[667,375]
];
async function sweep({run}){
  await run(input,{},async (p,shot)=>{
    let count=0;
    for(const lang of ['zh','en']){
      if(lang==='en')await p.locator('#lang').click();
      for (const [width,height] of screens){
        await p.setViewportSize({width,height});await frame(p);
        const label=lang+' '+width+'x'+height;
        const g=await validGeometry(p,label);
        assert.deepEqual([g.width,g.height],[width,height]);
        const issues=await p.evaluate(()=>{
          const bad=[];
          for(const el of document.querySelectorAll('nav button,.chapter,.meters,.tide,.bearings>div,.summary,.actions button,.tide-title,#phase,#chartname')){
            if(el.scrollWidth>el.clientWidth+2)bad.push([el.id||el.className,el.scrollWidth,el.clientWidth]);
          }
          for(const el of document.querySelectorAll('#board,[data-d],#lang,#maps,#guide,#hint')){
            const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
            if(!el.contains(hit))bad.push((el.id||el.dataset.d)+' occluded');
          }
          return bad;
        });
        assert.deepEqual(issues,[],label+' '+JSON.stringify(issues));
        if(width===320&&height===568&&lang==='zh')await shot(p,'compact');
        if(width===568&&height===320&&lang==='en')await shot(p,'landscape');
        count++;
      }
    }
    assert.equal(count,78);
    console.log('PASS responsive · 39 sizes × ZH and EN · 78 start screens · geometry and hit tests');
  });
}
module.exports={sweep,screens};
