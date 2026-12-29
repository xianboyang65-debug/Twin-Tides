'use strict';
/* Check version continuity through public controls. No save game, injected state or network. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {input,hash,launch,expect,checkWin,pad,txt,idle,keys}=require('./driver.cjs');
const base='notes/baseline/Twin-Tides.html';
const [names,...raw]=fs.readFileSync(path.join(__dirname,'steps.tsv'),'utf8').trimEnd().split(/\r?\n/).map(s=>s.split('\t'));
const rows=raw.map(v=>Object.fromEntries(names.map((key,i)=>[key,v[i]])));
async function main(){
  assert.equal(hash(base),'fe379912502239c5875eb798e072e9074ad701fdc3a1901abf5ff344c9a2bfdb');
  await launch('chrome',null,async({run})=>{
    console.log('Historical HTML · SHA-256 '+hash(base));
    await run(base,{},async p=>{
      let states=0;
      for(let chart=1;chart<=12;chart++){
        const expected=rows.filter(s=>+s.chart===chart);
        for(const r of expected){
          if(+r.step)await p.locator(pad(r.direction)).click();
          await expect(p,{chart,moves:+r.step,teal:r.teal,amber:r.amber,tide:r.tide_after==='flow'?'F':'M',arrived:r.won==='yes'});
          states++;
        }
        await checkWin(p,chart,expected.length-1);
        if(chart<12){await p.locator('#modal-body .primary').click();await idle(p);}
      }
      assert.match(await txt(p,'#modal-body'),/36 \/ 36/);
      assert.equal(states,133);
      console.log('PASS baseline · 12 starts + 121 helm clicks · 133 matching positions and tides · 36/36 stars');
    });
    for(const file of [base,input,'reference/index.html']){
      await run(file,{},async p=>{
        await keys(p,'dwd');await checkWin(p,1,3);
        const s=await expect(p,{moves:3,code:'D1D5M'});
        console.log('PASS '+file+' · D W D · '+s.code+' · '+s.moves+' moves · 3 stars');
      });
    }
  });
}
main().catch(e=>{console.error(e);process.exitCode=1;});
