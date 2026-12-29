'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,'reference',name),'utf8');
function pack() {
  let html = read('index.html');
  html=html.replace('<link rel="stylesheet" href="game.css">',()=>'<style>\n'+read('game.css')+'\n</style>');
  for(const script of ['charts.js','core.js','sea.js','helm.js']){
    const js=read(script);
    if(/<\/script/i.test(js))throw Error('Unexpected script delimiter in '+script);
    html=html.replace('<script src="'+script+'"></script>',()=>'<script>\n'+js+'\n</script>');
  }
  if(/<script [^>]*src=|<link [^>]*stylesheet/i.test(html))throw Error('Resources remain external');
  return html;
}
if(require.main===module){
  const result=pack();
  fs.writeFileSync(path.join(root,'Twin-Tides.html'),result);
  console.log('Twin-Tides.html · '+Buffer.byteLength(result,'utf8')+' bytes');
}
module.exports={pack};
