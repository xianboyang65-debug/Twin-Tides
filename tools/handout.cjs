'use strict';
// Copy only the question and the blank starting files. Never merge into an existing folder.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=fs.realpathSync(path.resolve(__dirname,'..'));
const files=['brief/BRIEF.md','starter/README.md','starter/charts.js','starter/core.js','starter/index.html','starter/scaffold.js'];
const [target,...extra]=process.argv.slice(2);
assert.ok(target && extra.length===0,'Use node tools/handout.cjs NEW_FOLDER');
const dest=path.resolve(target);
const physical=path.join(fs.realpathSync(path.dirname(dest)),path.basename(dest));
const rel=path.relative(root,physical);
assert.ok(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel),'Choose a new directory outside the repository');
for (const f of files)assert.ok(fs.lstatSync(path.join(root,f)).isFile());
fs.mkdirSync(physical);
for(const sub of ['brief','starter'])fs.mkdirSync(path.join(physical,sub));
for(const f of files){
  const src=path.join(root,f),out=path.join(physical,f);
  fs.copyFileSync(src,out,fs.constants.COPYFILE_EXCL);
  assert.deepEqual(fs.readFileSync(out),fs.readFileSync(src));
  console.log('COPIED '+f);
}
console.log('PASS handout · 6 files · brief and blank starter only');
